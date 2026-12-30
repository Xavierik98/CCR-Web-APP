import { prisma, type Prisma } from "@ccr/database";
import Link from "next/link";
import { Badge, Button, Card, Input, Notice, PageHeader, Select } from "@/components/ui";
import { WA_BUTTON, WhatsAppGlyph } from "@/components/whatsapp-glyph";
import { canEdit, requireAccess } from "@/lib/auth";
import { RESIDENCY_LABELS, formatDate, fullName } from "@/lib/labels";
import { NO_CARD_NEEDED, effectiveStatus, residencyAlerts } from "@/lib/residency";
import { NOT_CHILD } from "@/lib/follow-up";
import { siteOrigin } from "@/lib/tasks";
import { waLink } from "@/lib/whatsapp";
import { setResidencyStatus } from "./actions";

type Status = keyof typeof RESIDENCY_LABELS | "inconnu";

const STATUTS: { key: Status; label: string; sub: string; bar: string; tone: "blue" | "gold" | "magenta" | "neutral" }[] = [
  { key: "VALID", label: "Ont leur carte", sub: "en cours de validité", bar: "bg-ccr-blue", tone: "blue" },
  { key: "IN_PROGRESS", label: "Demande en cours", sub: "dossier déposé", bar: "bg-ccr-gold", tone: "gold" },
  { key: "EXPIRED", label: "Carte expirée", sub: "à renouveler", bar: "bg-ccr-orange", tone: "magenta" },
  { key: "NEVER_HAD", label: "N'ont pas de carte", sub: "jamais eue", bar: "bg-ccr-magenta", tone: "magenta" },
  { key: "inconnu", label: "Non renseigné", sub: "à demander", bar: "bg-ccr-ink/30", tone: "neutral" },
];

const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Dossiers de titre de séjour : données très sensibles, accès restreint
// (accompagnement social, responsable de la jeunesse, pasteur, super administrateur).
export default async function DossiersSejourPage({
  searchParams,
}: {
  searchParams: Promise<{ vue?: string; q?: string; nationalite?: string; note?: string }>;
}) {
  const user = await requireAccess("sejour");
  const editable = canEdit(user.role, "sejour");
  const { vue = "", q = "", nationalite = "", note } = await searchParams;

  // Adultes actifs, et toute personne qui a déjà un dossier. Les
  // ressortissants marocains sans dossier ne sont pas concernés.
  const where: Prisma.MemberWhereInput = { OR: [{ socialSupport: { isNot: null } }, { membershipStatus: "ACTIVE", AND: [NOT_CHILD, { OR: [{ nationality: null }, { nationality: { not: NO_CARD_NEEDED } }] }] }] };
  const [members, exempt, origin] = await Promise.all([
    prisma.member.findMany({
      where,
      orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      select: { id: true, firstName: true, lastName: true, title: true, phone: true, nationality: true, socialSupport: true },
    }),
    prisma.member.count({ where: { membershipStatus: "ACTIVE", nationality: NO_CARD_NEEDED, socialSupport: { is: null }, ...NOT_CHILD } }),
    siteOrigin(),
  ]);
  const all = members.map((m) => {
    const r = m.socialSupport;
    const alerts = r ? residencyAlerts(r) : [];
    return { m, r, alerts, status: (r ? effectiveStatus(r) : "inconnu") as Status, watch: alerts.some((a) => a.key !== "manquants" && a.key !== "sans") };
  });
  const nationalities = [...new Set(members.map((m) => m.nationality).filter((n): n is string => !!n))].sort((a, b) => a.localeCompare(b, "fr"));
  const words = plain(q).split(/\s+/).filter(Boolean);
  const pool = all.filter(({ m }) => (!nationalite || (nationalite === "inconnue" ? !m.nationality : m.nationality === nationalite)) && words.every((w) => plain(`${m.firstName} ${m.lastName} ${m.phone ?? ""}`).includes(w)));
  const count = (k: string) => pool.filter((x) => (k === "alertes" ? x.watch : x.status === k)).length;
  const shown = pool.filter((x) => (vue === "alertes" ? x.watch : STATUTS.some((s) => s.key === vue) ? x.status === vue : true));
  const answered = pool.length - count("inconnu");
  const url = (v: string) => {
    const p = new URLSearchParams({ ...(v ? { vue: v } : {}), ...(q ? { q } : {}), ...(nationalite ? { nationalite } : {}) }).toString();
    return p ? `/dossiers-sejour?${p}` : "/dossiers-sejour";
  };
  const ask = (m: (typeof members)[number]) => {
    if (!m.phone) return null;
    const message = `Bonjour ${m.firstName}, la communauté met à jour ses fiches pour mieux vous accompagner. Merci de compléter la vôtre, en particulier la partie confidentielle sur la carte de séjour : ${origin}/ma-fiche`;
    return waLink(m.phone, message);
  };

  return (
    <>
      <PageHeader title="Cartes de séjour" subtitle="Qui a sa carte, qui ne l'a pas, et qui accompagner. Données confidentielles, accès restreint." />
      {note ? <Notice>Réponse enregistrée.</Notice> : null}

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5 [&>a:last-child]:col-span-2 lg:[&>a:last-child]:col-span-1">
        {STATUTS.map((s) => (
          <Link key={s.key} href={url(vue === s.key ? "" : s.key)} aria-current={vue === s.key ? "true" : undefined} className={`glass-card lift relative overflow-hidden rounded-3xl p-4 ${vue === s.key ? "ring-2 ring-ccr-ink" : ""}`}>
            <span aria-hidden="true" className={`absolute inset-x-5 top-0 h-1 rounded-b-full ${s.bar}`} />
            <span className="block text-sm font-bold">{s.label}</span>
            <span className="mt-1 block font-display text-3xl font-black">{count(s.key)}</span>
            <span className="block text-xs text-ccr-ink/70">{s.sub}</span>
          </Link>
        ))}
      </div>

      {pool.length ? (
        <div className="glass-card mb-6 rounded-3xl p-4">
          <div className="flex h-3 gap-[2px] overflow-hidden rounded-full" role="img" aria-label={STATUTS.map((s) => `${s.label} : ${count(s.key)}`).join(", ")}>
            {STATUTS.filter((s) => count(s.key)).map((s) => <span key={s.key} className={s.bar} style={{ flexGrow: count(s.key), flexBasis: 0 }} />)}
          </div>
          <p className="mt-2 text-sm text-ccr-ink/70">
            Situation connue pour <span className="font-semibold text-ccr-ink">{answered} personne{answered > 1 ? "s" : ""} sur {pool.length}</span>.
            {exempt ? ` ${exempt} ressortissant${exempt > 1 ? "s" : ""} marocain${exempt > 1 ? "s" : ""} non concerné${exempt > 1 ? "s" : ""}.` : ""}
          </p>
        </div>
      ) : null}

      <form className="mb-4 flex flex-wrap items-center gap-2">
        {vue ? <input type="hidden" name="vue" value={vue} /> : null}
        <Input aria-label="Rechercher une personne" type="search" name="q" defaultValue={q} placeholder="Nom ou téléphone…" className="mt-0 min-w-0 flex-1 basis-48" />
        <Select aria-label="Nationalité" name="nationalite" defaultValue={nationalite} empty="Toutes les nationalités" options={[...nationalities.map((n) => [n, n] as [string, string]), ["inconnue", "Nationalité non renseignée"]]} className="mt-0 min-w-0 flex-1 basis-48" />
        <Button type="submit">Rechercher</Button>
        <Link href={url("alertes")} className={`rounded-full px-4 py-2.5 text-sm font-semibold ${vue === "alertes" ? "bg-ccr-ink text-ccr-cream" : "bg-white ring-1 ring-ccr-ink/15"}`}>
          À surveiller {count("alertes")}
        </Link>
        {vue || q || nationalite ? <Link href="/dossiers-sejour" className="px-2 text-sm font-semibold text-ccr-ink/70 hover:text-ccr-magenta">Tout afficher</Link> : null}
      </form>

      <p className="mb-3 text-sm text-ccr-ink/70"><span className="font-bold text-ccr-ink">{shown.length}</span> personne{shown.length > 1 ? "s" : ""}</p>
      <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {shown.map(({ m, r, alerts, status }) => {
          const s = STATUTS.find((x) => x.key === status)!;
          const wa = editable && status === "inconnu" ? ask(m) : null;
          return (
            <li key={m.id} className="flex flex-col rounded-3xl border border-ccr-ink/10 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link href={`/dossiers-sejour/${m.id}`} className="block font-semibold hover:text-ccr-magenta">{fullName(m)}</Link>
                  <span className="block text-xs text-ccr-ink/70">{m.nationality ?? "Nationalité non renseignée"}</span>
                </div>
                <Badge tone={s.tone}>{status === "inconnu" ? "Non renseigné" : RESIDENCY_LABELS[status]}</Badge>
              </div>
              {r?.documentExpiry ? <p className="mt-2 text-sm text-ccr-ink/80">Expiration : {formatDate(r.documentExpiry)}</p> : null}
              {alerts.length ? <div className="mt-2 flex flex-wrap gap-1">{alerts.filter((a) => a.key !== "sans").map((a) => <Badge key={a.key} tone={a.tone}>{a.label}</Badge>)}</div> : null}
              {r ? <p className="mt-2 text-xs text-ccr-ink/65">{r.lastReportedAt ? `Déclaré par la personne le ${formatDate(r.lastReportedAt)}` : `Mis à jour le ${formatDate(r.updatedAt)}`}</p> : null}
              {editable && status === "inconnu" ? (
                <div className="mt-auto space-y-2 pt-3">
                  <form action={setResidencyStatus} className="flex items-center gap-2">
                    <input type="hidden" name="memberId" value={m.id} />
                    <input type="hidden" name="retour" value={url(vue)} />
                    <Select aria-label={`Situation de ${fullName(m)}`} name="residencyStatus" required empty="Sa situation…" options={RESIDENCY_LABELS} className="mt-0 min-w-0" />
                    <button type="submit" className="shrink-0 rounded-full bg-ccr-ink px-3.5 py-2 text-xs font-semibold text-ccr-cream">Noter</button>
                  </form>
                  {wa ? (
                    <a href={wa} target="_blank" rel="noreferrer" className={`inline-flex w-full items-center justify-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold ${WA_BUTTON}`}>
                      <WhatsAppGlyph /> Lui demander sur WhatsApp
                    </a>
                  ) : null}
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>
      {shown.length === 0 ? <Card><p className="text-sm text-ccr-ink/70">Personne dans cette catégorie.</p></Card> : null}
      <p className="mt-6 text-xs text-ccr-ink/70">
        Chacun peut déclarer sa situation dans la partie confidentielle de « Ma fiche ». Elle arrive ici dès que la fiche est validée.
      </p>
    </>
  );
}
