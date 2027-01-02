import { PasskeySetup } from "@/components/passkey-setup";
import { visibleDepartmentIds } from "@/lib/department-programme";
import { prisma } from "@ccr/database";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Notice } from "@/components/ui";
import { canEdit, canOpen, canView, getDisplayName, requireUser } from "@/lib/auth";
import { attendanceScope } from "@/lib/children";
import { LEAD_ROLE } from "@/lib/posts";
import { JoinNotice, JoinRequests } from "@/components/join-requests";
import { joinRequests, ledDepartments } from "@/lib/join-requests";
import { duplicateCounts } from "@/lib/quality";
import { CONTENT_STATUS_LABELS, formatDate, fullName } from "@/lib/labels";
import { formatOccurrence, nextCulte, upcoming } from "@/lib/programme";
import { formatDue } from "@/lib/tasks";
import { eventReport } from "@/lib/pastor-report";
import { WhatsAppPreview } from "@/components/whatsapp-preview";
import { pledgesToRemind } from "@/lib/pledges";
import { lowStockItems } from "@/lib/appeal";
import { NEED_STATUS, departmentsFor, mad as madNeed } from "@/lib/needs";
import { qty } from "@/lib/stock";
import { FOLLOW_UP, FOLLOW_UP_ORDER, seesFollowUp } from "@/lib/follow-up";
import { birthdayLabel, upcomingBirthdays } from "@/lib/birthdays";

const TONES = {
  gold: "bg-gradient-to-br from-ccr-gold/20 to-ccr-gold/10 text-ccr-gold",
  blue: "bg-gradient-to-br from-ccr-blue/20 to-ccr-blue/10 text-ccr-blue",
  magenta: "bg-gradient-to-br from-ccr-magenta/20 to-ccr-magenta/10 text-ccr-magenta",
  ink: "bg-gradient-to-br from-ccr-ink/5 to-ccr-ink/10 text-ccr-ink/70",
  sky: "bg-gradient-to-br from-ccr-sky/25 to-ccr-sky/10 text-ccr-blue",
  orange: "bg-gradient-to-br from-ccr-orange/25 to-ccr-orange/10 text-ccr-orange",
};

function StatCard({
  icon,
  tone,
  label,
  value,
  hint,
  href,
}: {
  icon: IconName;
  tone: keyof typeof TONES;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  href?: string;
}) {
  const body = (
    <div className="glass-card lift group h-full rounded-3xl p-4 md:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs leading-tight text-ccr-ink/70 md:text-sm">{label}</p>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full md:h-10 md:w-10 ${TONES[tone]}`}>
          <Icon name={icon} className="h-4 w-4 md:h-5 md:w-5" />
        </span>
      </div>
      <p className="mt-1 font-display text-2xl font-black [font-variant-numeric:lining-nums] md:text-4xl">{value}</p>
      {hint ? <p className="mt-1 text-[11px] leading-snug text-ccr-ink/70 md:text-xs">{hint}</p> : null}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

function Panel({ title, action, children, className = "" }: { title: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl bg-white/60 backdrop-blur-xl border border-white/40 p-6 shadow-[0_8px_32px_rgba(0,0,0,0.08)] transition-all duration-300 ${className}`}>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="font-display text-xl font-bold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-sm font-semibold text-ccr-magenta hover:underline">
      {children}
    </Link>
  );
}

const money = (n: number) => `${n.toLocaleString("fr-FR")} MAD`;

export default async function TableauDeBordPage({
  searchParams,
}: {
  searchParams: Promise<{ erreur?: string; demande?: string }>;
}) {
  const user = await requireUser();
  const { erreur, demande } = await searchParams;
  const attendance = await attendanceScope(user);
  const see = {
    membres: canView(user.role, "membres"),
    presences: attendance.view && !attendance.childrenOnly,
    departements: await canOpen(user, "departements"),
    collecte: canView(user.role, "collecte"),
    actualites: canView(user.role, "actualites"),
    fiches: canView(user.role, "fiches"),
  };

  const suiviVisible = await seesFollowUp(user);
  const [actifs, parCategorie, rassemblements, departements, fichesEnAttente, promesses, contenus, suivi] = await Promise.all([
    prisma.member.count({ where: { membershipStatus: "ACTIVE" } }),
    prisma.member.groupBy({ by: ["category"], where: { membershipStatus: "ACTIVE" }, _count: true }),
    prisma.serviceEvent.findMany({ where: { startAt: { lte: new Date() } }, orderBy: { startAt: "desc" }, take: 8 }),
    prisma.department.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { memberships: true } },
        memberships: {
          where: LEAD_ROLE,
          include: { member: { select: { id: true, firstName: true, lastName: true } } },
        },
      },
    }),
    see.fiches ? prisma.memberSubmission.count({ where: { status: "PENDING" } }) : 0,
    see.collecte ? prisma.pledge.aggregate({ _sum: { amountPromised: true, amountPaid: true }, _count: true }) : null,
    see.actualites
      ? prisma.content.findMany({ orderBy: { updatedAt: "desc" }, take: 3, select: { id: true, title: true, status: true, updatedAt: true } })
      : [],
    suiviVisible
      ? prisma.member.groupBy({ by: ["followUpStatus"], where: { membershipStatus: "ACTIVE", groupId: { not: null } }, _count: true })
      : [],
  ]);
  const suiviTotal = suivi.reduce((n, r) => n + r._count, 0);
  const suiviDe = (s: string | null) => suivi.find((r) => r.followUpStatus === s)?._count ?? 0;
  // Pasteur (et super administrateur) : le rapport du dernier rassemblement.
  const dernierCulte =
    user.role === "PASTOR" || user.role === "SUPER_ADMIN"
      ? await prisma.serviceEvent.findFirst({ where: { type: "SERVICE", startAt: { lte: new Date() } }, orderBy: { startAt: "desc" } })
      : null;
  const rapportPasteur = dernierCulte ? await eventReport(dernierCulte.id) : null;
  const relancesCollecte = user.role === "TREASURER" ? (await pledgesToRemind()).length : 0;
  const demandesSoutien = canView(user.role, "social") ? await prisma.supportRequest.count({ where: { status: "NEW" } }) : 0;
  const stockBas = canEdit(user.role, "social") ? await lowStockItems() : [];
  // États de besoin : à valider (pasteur, trésorerie) ou ceux de mes départements.
  const besoinsDecider = canEdit(user.role, "besoins");
  const voitBesoins = await canOpen(user, "besoins");
  const mesDepartements = voitBesoins ? await departmentsFor(user) : [];
  const besoins = voitBesoins
    ? await prisma.needsStatement.findMany({
        where: besoinsDecider || ["ADMIN", "SECRETARY"].includes(user.role)
          ? { status: { in: ["SUBMITTED", "APPROVED", "PARTIAL"] } }
          : { departmentId: { in: mesDepartements.map((d) => d.id) }, status: { not: "DONE" } },
        orderBy: [{ status: "asc" }, { urgent: "desc" }, { createdAt: "desc" }],
        include: { department: { select: { name: true } } },
        take: 6,
      })
    : [];
  const doublons = canEdit(user.role, "membres") ? await duplicateCounts().catch(() => null) : null;
  const dirige = await ledDepartments(user);
  const demandesEquipe = await joinRequests(dirige.map((d) => d.name));
  const rappels = await prisma.task.findMany({
    where: { assigneeId: user.id, doneAt: null },
    orderBy: { dueAt: "asc" },
    take: 3,
  });
  const compte = (c: string | null) => parCategorie.find((g) => g.category === c)?._count ?? 0;

  // Une seule requête pour les présences des derniers rassemblements (au lieu d'une
  // par rassemblement), regroupées ensuite par rassemblement et par catégorie.
  const pointages = await prisma.attendance.findMany({
    where: { eventId: { in: rassemblements.map((c) => c.id) }, present: true },
    select: { eventId: true, member: { select: { category: true } } },
  });
  const resumes = rassemblements.map((event) => {
    const byCategory = { MAN: 0, WOMAN: 0, CHILD: 0, UNKNOWN: 0 };
    let total = 0;
    for (const p of pointages) {
      if (p.eventId !== event.id) continue;
      byCategory[p.member.category ?? "UNKNOWN"] += 1;
      total += 1;
    }
    return { event, summary: { total, byCategory } };
  });
  const [dernier, precedent] = resumes;
  const ecart = dernier && precedent ? dernier.summary.total - precedent.summary.total : null;

  // Suivi pastoral : membres actifs venus à au moins un des rassemblements plus
  // anciens, mais absents des trois derniers rassemblements enregistrés.
  let aSuivre: { id: string; firstName: string; lastName: string; vu: Date }[] = [];
  if (see.membres && rassemblements.length >= 4) {
    const recents = rassemblements.slice(0, 3).map((c) => c.id);
    const anciens = rassemblements.slice(3).map((c) => c.id);
    const rows = await prisma.member.findMany({
      where: {
        membershipStatus: "ACTIVE",
        attendances: { some: { eventId: { in: anciens } }, none: { eventId: { in: recents } } },
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        attendances: { orderBy: { event: { startAt: "desc" } }, take: 1, select: { event: { select: { startAt: true } } } },
      },
    });
    aSuivre = rows
      .map((m) => ({ id: m.id, firstName: m.firstName, lastName: m.lastName, vu: m.attendances[0].event.startAt }))
      .sort((a, b) => +b.vu - +a.vu);
  }

  const rassemblement = nextCulte();
  const semaine = upcoming(5).filter((o) => +o.date !== +rassemblement.date).slice(0, 4);
  // Responsables de département : seulement leur(s) département(s).
  const visibles = await visibleDepartmentIds(user);
  const equipes = [...departements]
    .filter((d) => visibles === "all" || visibles.includes(d.id))
    .sort((a, b) => b._count.memberships - a._count.memberships)
    .slice(0, 6);
  const chiffresEglise = see.membres || see.presences;
  const today = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Casablanca" });
  const maxPresents = Math.max(...resumes.map((r) => r.summary.total), 1);
  // Anniversaires du jour et des 7 prochains jours : un bandeau pour fêter.
  const anniversaires = await upcomingBirthdays(7).catch(() => []);
  const fetes = anniversaires.filter((b) => b.inDays === 0);
  const bientot = anniversaires.filter((b) => b.inDays > 0);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 md:mb-8 md:gap-4">
        <div>
          <p className="text-sm capitalize text-ccr-ink/70">{today}</p>
          <h1 className="mt-1 font-display text-2xl font-black md:text-4xl">Bonjour {(await getDisplayName(user)).first} !</h1>
          <span aria-hidden="true" className="mt-2 block h-1 w-14 rounded-full bg-ccr-spectrum" />
          <p className="mt-1 text-sm text-ccr-ink/70">Votre tableau de bord : la vie de la communauté en un coup d&rsquo;œil, calculée en direct.</p>
        </div>
        {canEdit(user.role, "actualites") ? (
          <Link
            href="/cms/nouveau"
            className="inline-flex items-center gap-2 rounded-full bg-ccr-ink px-5 py-2.5 text-sm font-semibold text-ccr-cream transition-colors hover:bg-ccr-ink/85"
          >
            <Icon name="plus" className="h-4 w-4" /> Publier
          </Link>
        ) : null}
      </div>

      <PasskeySetup />
      <JoinNotice result={demande} />
      {demandesEquipe.length ? (
        <div className="mb-5 md:mb-6">
          <JoinRequests
            requests={demandesEquipe.map((m) => ({ ...m, departmentId: dirige.find((d) => d.name === m.department)!.id }))}
            back="/tableau-de-bord"
            several={dirige.length > 1}
          />
        </div>
      ) : null}
      {doublons && doublons.sure + doublons.check > 0 ? (
        <Link href="/membres/qualite" className="glass-card mb-5 flex items-center gap-4 rounded-3xl p-4 md:mb-6">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ccr-magenta/10 text-ccr-magenta">
            <Icon name="users" className="h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-display text-base font-bold">
              {doublons.sure ? `${doublons.sure} doublon${doublons.sure > 1 ? "s" : ""} certain${doublons.sure > 1 ? "s" : ""} à fusionner` : "Des fiches se ressemblent"}
            </span>
            <span className="block text-sm text-ccr-ink/70">
              {doublons.check ? `${doublons.check} ressemblance${doublons.check > 1 ? "s" : ""} à vérifier. ` : ""}Les informations sont réunies, rien n&rsquo;est perdu.
            </span>
          </span>
          <Icon name="arrow" className="h-5 w-5 shrink-0 text-ccr-ink/65" />
        </Link>
      ) : null}

      {erreur === "role" ? <Notice tone="magenta">Votre rôle ne donne pas accès à cette rubrique.</Notice> : null}

      {anniversaires.length ? (
        <Link
          href="/anniversaires"
          className="group relative mb-5 flex items-center gap-4 overflow-hidden rounded-3xl bg-ccr-ink p-4 text-ccr-cream shadow-lg transition-transform hover:-translate-y-0.5 md:mb-8 md:p-5"
        >
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1 bg-ccr-spectrum" />
          <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-ccr-magenta/30 blur-3xl" />
          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-ccr-gold to-ccr-orange text-white">
            <Icon name="cake" className="h-6 w-6" />
          </span>
          <div className="relative min-w-0 flex-1">
            {fetes.length ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ccr-gold-light">Anniversaire{fetes.length > 1 ? "s" : ""} aujourd&rsquo;hui</p>
                <p className="truncate font-display text-lg font-bold">{fetes.map((b) => b.firstName).join(", ")} : on fête !</p>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ccr-gold-light">Anniversaires cette semaine</p>
                <p className="truncate font-display text-lg font-bold">
                  {bientot.map((b) => `${b.firstName} (${birthdayLabel(b)})`).join(", ")}
                </p>
              </>
            )}
            {fetes.length && bientot.length ? (
              <p className="truncate text-xs text-ccr-cream/60">Puis cette semaine : {bientot.map((b) => b.firstName).join(", ")}</p>
            ) : null}
          </div>
          <Icon name="arrow" className="relative h-5 w-5 shrink-0 text-ccr-cream/60 transition-transform group-hover:translate-x-1" />
        </Link>
      ) : null}

      {rapportPasteur ? (
        <section className="mb-6 grid gap-5 rounded-2xl border border-ccr-ink/[0.06] bg-white p-5 md:grid-cols-[1fr_1.2fr] md:p-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ccr-gold-deep">Rapport du dernier rassemblement</p>
            <p className="mt-1 font-display text-2xl font-bold">{formatDate(rapportPasteur.event.startAt)}</p>
            <div className="mt-4 grid grid-cols-6 gap-2 text-center sm:grid-cols-5">
              {[
                ["Sur place", rapportPasteur.total],
                ["Hommes", rapportPasteur.counts.MAN],
                ["Femmes", rapportPasteur.counts.WOMAN],
                ["Enfants", rapportPasteur.counts.CHILD],
                ["En ligne", rapportPasteur.online],
              ].map(([label, v], i) => (
                <div key={label} className={`rounded-xl bg-ccr-cream p-2 sm:col-span-1 ${i === 0 ? "order-1 col-span-3 sm:order-none" : i === 4 ? "order-2 col-span-3 sm:order-none" : "order-3 col-span-2 sm:order-none"}`}>
                  <p className="font-display text-2xl font-black">{v}</p>
                  <p className="text-[11px] text-ccr-ink/70">{label}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-ccr-ink/70">
              {rapportPasteur.event.attendanceReportSentAt ? "Envoyé sur WhatsApp." : "Pas encore envoyé sur WhatsApp."}{" "}
              <Link href={`/presences/${rapportPasteur.event.id}`} className="font-semibold text-ccr-magenta hover:underline">
                Voir le pointage&nbsp;&rarr;
              </Link>
            </p>
          </div>
          <WhatsAppPreview text={rapportPasteur.text} />
        </section>
      ) : null}

      {demandesSoutien > 0 ? (
        <Link
          href="/accompagnement-social/demandes"
          className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-ccr-magenta/30 bg-ccr-magenta/[0.06] px-5 py-4 transition-colors hover:bg-ccr-magenta/10"
        >
          <span className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ccr-magenta/15 text-ccr-magenta">
              <Icon name="heart" className="h-5 w-5" />
            </span>
            <span>
              <span className="block font-semibold">
                {demandesSoutien} demande{demandesSoutien > 1 ? "s" : ""} de soutien à traiter
              </span>
              <span className="block text-xs text-ccr-ink/70">Envoyée(s) depuis le site de la communauté</span>
            </span>
          </span>
          <Icon name="arrow" className="h-5 w-5 text-ccr-magenta" />
        </Link>
      ) : null}

      {voitBesoins && (besoins.length > 0 || mesDepartements.length > 0) ? (
        <section className="mb-6 rounded-2xl border border-ccr-ink/[0.06] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <Icon name="list" className="h-5 w-5 text-ccr-gold" />
              États de besoin
              {besoins.filter((b) => b.status === "SUBMITTED").length ? (
                <span className="rounded-full bg-ccr-magenta/10 px-2.5 py-0.5 text-sm text-ccr-magenta">
                  {besoins.filter((b) => b.status === "SUBMITTED").length} à valider
                </span>
              ) : null}
            </h2>
            <div className="flex items-center gap-4">
              {mesDepartements.length ? (
                <Link href="/besoins/nouveau" className="text-sm font-semibold text-ccr-ink hover:underline">+ Faire un état de besoin</Link>
              ) : null}
              <Link href="/besoins" className="text-sm font-semibold text-ccr-magenta hover:underline">Tout voir &rarr;</Link>
            </div>
          </div>
          {besoins.length === 0 ? (
            <p className="mt-2 text-sm text-ccr-ink/70">Aucun état de besoin en cours.</p>
          ) : (
            <ul className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
              {besoins.map((b) => (
                <li key={b.id} className="min-w-0">
                  <Link href={`/besoins/${b.id}`} className="flex items-center justify-between gap-3 rounded-xl bg-ccr-cream px-4 py-3 hover:bg-ccr-gold/10">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{b.title}</span>
                      <span className="block text-xs text-ccr-ink/70">
                        {b.department.name}
                        {b.total !== null ? `, ${madNeed(Number(b.total))}` : ""}
                        {b.urgent ? ", urgent" : ""}
                      </span>
                    </span>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${b.status === "SUBMITTED" ? "bg-gradient-to-br from-ccr-magenta/20 to-ccr-magenta/10 text-ccr-magenta" : "bg-gradient-to-br from-ccr-blue/20 to-ccr-blue/10 text-ccr-blue"}`}>
                      {NEED_STATUS[b.status].label}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : null}

      {stockBas.length > 0 ? (
        <Link
          href="/accompagnement-social/stock"
          className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-ccr-gold/40 bg-ccr-gold/[0.08] px-5 py-4 transition-colors hover:bg-ccr-gold/15"
        >
          <span className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ccr-gold/20 text-ccr-ink">
              <Icon name="heart" className="h-5 w-5" />
            </span>
            <span>
              <span className="block font-semibold">
                Stock bas : {stockBas.length} article{stockBas.length > 1 ? "s" : ""} à réapprovisionner
              </span>
              <span className="block text-xs text-ccr-ink/70">
                {stockBas.map((i) => `${i.name} : ${qty(i.quantity)} ${i.unit}`).join(", ")}
              </span>
            </span>
          </span>
          <Icon name="arrow" className="h-5 w-5 text-ccr-ink/70" />
        </Link>
      ) : null}

      {relancesCollecte > 0 ? (
        <Link
          href="/mes-taches"
          className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-ccr-magenta/30 bg-ccr-magenta/[0.06] px-5 py-4 transition-colors hover:bg-ccr-magenta/10"
        >
          <span className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ccr-magenta/15 text-ccr-magenta">
              <Icon name="coins" className="h-5 w-5" />
            </span>
            <span>
              <span className="block font-semibold">{relancesCollecte} engagement{relancesCollecte > 1 ? "s" : ""} à relancer</span>
              <span className="block text-xs text-ccr-ink/70">Relance WhatsApp en un clic depuis Mes tâches ou la Collecte</span>
            </span>
          </span>
          <Icon name="arrow" className="h-5 w-5 text-ccr-magenta" />
        </Link>
      ) : null}

      {rappels.length > 0 ? (
        <section className="mb-6 rounded-2xl border border-ccr-gold/40 bg-ccr-gold/10 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <Icon name="calendar" className="h-5 w-5" /> Mes rappels
            </h2>
            <MoreLink href="/mes-taches">Toutes mes tâches &rarr;</MoreLink>
          </div>
          <ul className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-3">
            {rappels.map((t) => (
              <li key={t.id} className="min-w-0 rounded-xl bg-white px-4 py-3">
                <p className="line-clamp-2 text-sm font-semibold">{t.title}</p>
                <p className={`text-xs ${t.dueAt < new Date() ? "font-semibold text-ccr-magenta" : "text-ccr-ink/70"}`}>{formatDue(t.dueAt)}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {suiviVisible && suiviTotal ? (
        <Link href="/suivi" className="mb-6 block rounded-2xl border border-ccr-ink/[0.06] bg-white p-5 transition-colors hover:border-ccr-gold/40">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-bold">Suivi des personnes</h2>
            <span className="text-sm text-ccr-ink/70">{suiviTotal} personne(s) suivie(s)</span>
          </div>
          <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-ccr-ink/5" aria-hidden="true">
            {FOLLOW_UP_ORDER.map((s) =>
              suiviDe(s) ? <span key={s} className={FOLLOW_UP[s].bar} style={{ width: `${(100 * suiviDe(s)) / suiviTotal}%` }} /> : null,
            )}
          </div>
          <ul className="mt-3 flex flex-wrap gap-2 text-xs">
            {FOLLOW_UP_ORDER.map((s) => (
              <li key={s} className={`rounded-full px-2.5 py-1 font-semibold ${FOLLOW_UP[s].chip}`}>
                {FOLLOW_UP[s].label} : {suiviDe(s)}
              </li>
            ))}
            <li className="rounded-full border border-dashed border-ccr-ink/20 px-2.5 py-1 font-semibold text-ccr-ink/70">Sans niveau : {suiviDe(null)}</li>
          </ul>
        </Link>
      ) : null}

      {chiffresEglise ? (
      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        <StatCard
          icon="users"
          tone="gold"
          label="Membres actifs"
          value={actifs}
          hint={`${compte("MAN")} hommes, ${compte("WOMAN")} femmes, ${compte("CHILD")} enfants`}
          href={see.membres ? "/membres" : undefined}
        />
        <StatCard
          icon="check"
          tone="blue"
          label="Présents au dernier rassemblement"
          value={dernier?.summary.total ?? 0}
          hint={
            dernier ? (
              <>
                le {formatDate(dernier.event.startAt)}
                {ecart !== null ? (
                  <span className={ecart >= 0 ? "text-ccr-blue" : "text-ccr-magenta"}>
                    {" "}
                    ({ecart >= 0 ? "+" : ""}
                    {ecart} par rapport au précédent)
                  </span>
                ) : null}
              </>
            ) : (
              "aucun rassemblement enregistré"
            )
          }
          href={attendance.reports ? "/presences/statistiques" : attendance.view ? "/presences" : undefined}
        />
        {see.fiches ? (
          <StatCard icon="inbox" tone="magenta" label="Fiches à valider" value={fichesEnAttente} hint="envoyées par les membres" href="/fiches" />
        ) : (
          <StatCard icon="layers" tone="magenta" label="Départements" value={departements.length} href={see.departements ? "/departements" : undefined} />
        )}
        {promesses ? (
          <StatCard
            icon="coins"
            tone="orange"
            label="Collecte : reçu"
            value={money(Number(promesses._sum.amountPaid ?? 0))}
            hint={`sur ${money(Number(promesses._sum.amountPromised ?? 0))} promis, ${promesses._count} engagements`}
            href="/collecte"
          />
        ) : (
          <StatCard icon="layers" tone="sky" label="Départements" value={departements.length} href={see.departements ? "/departements" : undefined} />
        )}
      </div>
      ) : null}

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Panel
          title="Prochain rassemblement"
          className="xl:col-span-2"
          action={see.presences ? <MoreLink href="/presences">Présences &rarr;</MoreLink> : null}
        >
          <div className="grid gap-6 md:grid-cols-[1.1fr_1fr]">
            <div className="rounded-2xl bg-ccr-ink p-5 text-ccr-cream">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ccr-gold-light">{formatOccurrence(rassemblement.date)}</p>
              <p className="mt-2 font-display text-2xl font-bold">{rassemblement.titre}</p>
              <p className="mt-1 flex items-center gap-2 text-sm text-ccr-cream/70">
                <Icon name="clock" className="h-4 w-4" /> {rassemblement.horaire}
              </p>
              <div className="mt-5 border-t border-ccr-cream/10 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-ccr-cream/50">Cette semaine aussi</p>
                <ul className="mt-2 space-y-1.5 text-sm">
                  {semaine.map((o) => (
                    <li key={`${o.titre}-${+o.date}`} className="flex justify-between gap-3">
                      <span>{o.titre}</span>
                      <span className="shrink-0 capitalize text-ccr-cream/60">
                        {o.date.toLocaleDateString("fr-FR", { weekday: "short", timeZone: "UTC" })} {o.horaire.split(" - ")[0]}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-ccr-ink/70">{visibles === "all" ? "Équipes de service" : "Mon équipe"}</p>
              <ul className="mt-2 divide-y divide-ccr-ink/5">
                {equipes.map((d) => (
                  <li key={d.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{d.name}</p>
                      <p className="truncate text-xs text-ccr-ink/70">
                        {d.memberships.length
                          ? d.memberships.map((m) => fullName(m.member)).join(", ")
                          : "Responsable non renseigné"}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-ccr-cream px-2.5 py-0.5 text-xs font-semibold text-ccr-ink/70">
                      {d._count.memberships}
                    </span>
                  </li>
                ))}
              </ul>
              {see.departements ? (
                <div className="mt-2">
                  <MoreLink href="/departements">{visibles === "all" ? "Tous les départements" : "Voir mon département"} &rarr;</MoreLink>
                </div>
              ) : null}
            </div>
          </div>
        </Panel>

        {see.membres ? (
          <Panel title="Suivi pastoral" action={<span className="text-xs text-ccr-ink/70">{aSuivre.length} à appeler</span>}>
            <p className="-mt-2 mb-3 text-xs text-ccr-ink/70">Absents des trois derniers rassemblements, présents avant.</p>
            {aSuivre.length === 0 ? (
              <p className="text-sm text-ccr-ink/70">Personne à relancer pour l&rsquo;instant.</p>
            ) : (
              <ul className="space-y-1">
                {aSuivre.slice(0, 7).map((m) => (
                  <li key={m.id}>
                    <Link href={`/membres/${m.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-ccr-cream">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ccr-magenta/10 text-xs font-bold text-ccr-magenta">
                        {(m.firstName[0] ?? "") + (m.lastName[0] ?? "")}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{fullName(m)}</span>
                        <span className="block text-xs text-ccr-ink/70">vu le {formatDate(m.vu)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {aSuivre.length > 7 ? <p className="mt-2 text-xs text-ccr-ink/70">et {aSuivre.length - 7} autres</p> : null}
          </Panel>
        ) : null}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        {see.presences ? (
          <Panel title="Présences des derniers rassemblements" className="xl:col-span-2" action={<MoreLink href="/presences">Tout voir &rarr;</MoreLink>}>
            <div className="space-y-3">
              {resumes.slice(0, 6).map(({ event, summary }) => (
                <Link key={event.id} href={`/presences/${event.id}`} className="block">
                  <div className="flex items-center justify-between text-sm">
                    <span>{formatDate(event.startAt)}</span>
                    <span className="font-semibold">
                      {summary.total}{" "}
                      <span className="font-normal text-ccr-ink/70">
                        ({summary.byCategory.MAN} H, {summary.byCategory.WOMAN} F, {summary.byCategory.CHILD} E)
                      </span>
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-ccr-ink/5">
                    <div className="h-2 rounded-full bg-ccr-gold" style={{ width: `${(summary.total / maxPresents) * 100}%` }} />
                  </div>
                </Link>
              ))}
              {resumes.length === 0 ? <p className="text-sm text-ccr-ink/70">Aucun rassemblement enregistré.</p> : null}
            </div>
          </Panel>
        ) : null}

        {see.actualites ? (
          <section className="rounded-2xl border-2 border-dashed border-ccr-ink/15 p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-ccr-gold/20 to-ccr-gold/10 text-ccr-gold">
                <Icon name="pen" className="h-5 w-5" />
              </span>
              <h2 className="font-display text-xl font-bold">Publications</h2>
            </div>
            {contenus.length === 0 ? (
              <p className="mt-4 text-sm text-ccr-ink/70">Aucune actualité pour l&rsquo;instant.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {contenus.map((c) => (
                  <li key={c.id}>
                    <Link href={`/cms/${c.id}`} className="block hover:text-ccr-magenta">
                      <span className="block truncate text-sm font-semibold">{c.title}</span>
                      <span className="text-xs text-ccr-ink/70">
                        {CONTENT_STATUS_LABELS[c.status]}, modifiée le {formatDate(c.updatedAt)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-5 flex flex-wrap gap-3">
              {canEdit(user.role, "actualites") ? (
                <Link href="/cms/nouveau" className="inline-flex items-center gap-1.5 rounded-full bg-ccr-gold px-4 py-2 text-sm font-semibold text-ccr-ink hover:bg-ccr-gold-light">
                  <Icon name="plus" className="h-4 w-4" /> Nouvelle actualité
                </Link>
              ) : null}
              <MoreLink href="/cms">Toutes les actualités</MoreLink>
            </div>
          </section>
        ) : null}
      </div>
    </>
  );
}
