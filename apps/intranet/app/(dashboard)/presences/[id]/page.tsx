import { prisma } from "@ccr/database";
import { notFound, redirect } from "next/navigation";
import { SendReportButton } from "@/components/send-report-button";
import { WhatsAppPreview } from "@/components/whatsapp-preview";
import { Button, Card, Input, Notice, PageHeader } from "@/components/ui";
import { isAttendanceLocked } from "@/lib/attendance-lock";
import { requireUser } from "@/lib/auth";
import { attendanceScope } from "@/lib/children";
import { formatDate } from "@/lib/labels";
import { eventReport } from "@/lib/pastor-report";
import { autoSendAvailable, recipientPhone, waLink } from "@/lib/whatsapp";
import { addNewcomer, deleteEvent, sendPastorReportNow, setOnlineCount } from "../actions";
import { WA_BUTTON, WhatsAppGlyph } from "@/components/whatsapp-glyph";
import { siteOrigin } from "@/lib/tasks";
import { Checklist } from "./checklist";
import { guessCategory } from "@/lib/gender-guess";

export default async function PointagePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ rapport?: string; enligne?: string; nouveau?: string; connu?: string; nouveau_erreur?: string }>;
}) {
  const user = await requireUser();
  const scope = await attendanceScope(user);
  if (!scope.view) redirect("/tableau-de-bord?erreur=role");
  const kids = scope.childrenOnly;
  const { id } = await params;
  const { rapport, enligne, nouveau, connu, nouveau_erreur } = await searchParams;

  const event = await prisma.serviceEvent.findUnique({
    where: { id },
    include: { attendances: { select: { memberId: true, checkInMethod: true } } },
  });
  if (!event) notFound();
  const locked = isAttendanceLocked(event.startAt, user.role);
  const editable = scope.edit && !locked;
  const presentIds = new Set(event.attendances.map((a) => a.memberId));
  const onlineIds = new Set(event.attendances.filter((a) => a.checkInMethod === "ONLINE").map((a) => a.memberId));

  // Membres actifs, plus ceux déjà pointés même s'ils sont partis depuis.
  const members = await prisma.member.findMany({
    where: kids ? { category: "CHILD", OR: [{ membershipStatus: "ACTIVE" }, { id: { in: [...presentIds] } }] } : { OR: [{ membershipStatus: "ACTIVE" }, { id: { in: [...presentIds] } }] },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    select: { id: true, firstName: true, lastName: true, category: true },
  });
  const rows = members.map((m) => ({
    id: m.id,
    lastName: m.lastName,
    firstName: m.firstName,
    present: presentIds.has(m.id),
    online: onlineIds.has(m.id),
    category: m.category ?? ("UNKNOWN" as const),
    guess: m.category ? null : guessCategory(m.firstName),
  }));
  // Tri par nom (ou par prénom quand le nom manque), sans tenir compte des accents.
  rows.sort((a, b) => (a.lastName || a.firstName).localeCompare(b.lastName || b.firstName, "fr", { sensitivity: "base" }));

  const report = !scope.reports ? null : await eventReport(event.id);
  const pastorPhone = await recipientPhone("pasteur");
  const auto = autoSendAvailable("pasteur");
  const isSunday = event.startAt.toLocaleDateString("en-US", { weekday: "short", timeZone: "Africa/Casablanca" }) === "Sun";

  return (
    <>
      <PageHeader
        title={event.title}
        subtitle={
          editable
            ? `${formatDate(event.startAt)}. Tout est enregistré au fur et à mesure.`
            : formatDate(event.startAt)
        }
        back={{ href: "/presences", label: "Tous les dimanches" }}
      />
      {kids ? <Notice>Vous pointez les enfants de l&rsquo;Écodim. Un nouvel enfant ? Ajoutez-le ci-dessous, il rejoint l&rsquo;Écodim automatiquement.</Notice> : null}
      {locked && scope.edit ? (
        <Notice tone="magenta">Pointage clôturé : la date du rassemblement est passée, il ne peut plus être modifié. Seul le super administrateur peut le corriger.</Notice>
      ) : null}

      {editable || nouveau ? <NewcomerCard eventId={event.id} editable={editable} added={nouveau} known={!!connu} error={nouveau_erreur} childrenOnly={kids} /> : null}

      <Checklist
        eventId={event.id}
        eventLabel={`${event.title} (${formatDate(event.startAt)})`}
        rows={rows}
        onlineWithoutName={event.onlineCount ?? 0}
        editable={editable}
        reports={scope.reports}
      />

      {rapport === "envoye" ? <Notice>Rapport envoyé au pasteur sur WhatsApp.</Notice> : null}
      {rapport === "echec" ? <Notice tone="magenta">L&rsquo;envoi automatique a échoué : utilisez le bouton WhatsApp.</Notice> : null}
      {enligne ? <Notice>Connectés sans nom enregistrés.</Notice> : null}

      {report ? (
        <Card className="mt-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-bold">Rapport pour le pasteur</h2>
              <p className="mt-1 text-sm text-ccr-ink/70">
                {event.attendanceReportSentAt
                  ? `Envoyé le ${event.attendanceReportSentAt.toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Casablanca" })}.`
                  : isSunday && auto
                    ? "Envoi automatique prévu ce dimanche à 13h45."
                    : "Pas encore envoyé."}
              </p>
            </div>
            {editable && scope.manage ? (
              <form action={setOnlineCount} className="flex items-end gap-2">
                <input type="hidden" name="eventId" value={event.id} />
                <label className="block">
                  <span className="text-xs font-semibold text-ccr-ink/70">Connectés sans nom</span>
                  <Input name="onlineCount" type="number" min={0} defaultValue={event.onlineCount ?? ""} placeholder="0" className="w-28" />
                </label>
                <Button type="submit" variant="secondary">OK</Button>
              </form>
            ) : null}
          </div>
          <WhatsAppPreview text={report.text} className="mt-4 max-w-xl" />
          {editable && scope.manage ? (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              {pastorPhone ? (
                <SendReportButton eventId={event.id} href={waLink(pastorPhone, report.text)} />
              ) : (
                <span className="text-sm text-ccr-magenta">Numéro du pasteur introuvable (fiche avec la fonction « Pasteur principal »).</span>
              )}
              {auto ? (
                <form action={sendPastorReportNow}>
                  <input type="hidden" name="eventId" value={event.id} />
                  <Button type="submit" variant="secondary">Envoyer automatiquement maintenant</Button>
                </form>
              ) : (
                <span className="text-xs text-ccr-ink/70">Envoi automatique non configuré : le bouton ouvre WhatsApp avec le message prêt.</span>
              )}
            </div>
          ) : null}
        </Card>
      ) : null}

      {editable && scope.manage ? (
        <form action={deleteEvent} className="mt-6 space-y-2">
          <input type="hidden" name="id" value={event.id} />
          <label className="flex items-center gap-2 text-xs text-ccr-ink/70">
            <input type="checkbox" name="confirm" required />
            Je confirme la suppression de ce rassemblement et de son pointage
          </label>
          <Button type="submit" variant="danger">Supprimer ce rassemblement</Button>
        </form>
      ) : null}
    </>
  );
}

const NEWCOMER_ERRORS: Record<string, string> = {
  nom: "Indiquez au moins le prénom (lettres uniquement).",
  telephone: "Numéro non conforme. Exemple : 06 12 34 56 78.",
  categorie: "Choisissez homme, femme ou enfant.",
};

// Nouveau venu : ajout express pendant le rassemblement, suivi attribué
// automatiquement, puis lien « Ma fiche » à lui envoyer.
async function NewcomerCard({ eventId, editable, added, known, error, childrenOnly = false }: { eventId: string; editable: boolean; added?: string; known: boolean; error?: string; childrenOnly?: boolean }) {
  const m = added
    ? await prisma.member.findUnique({
        where: { id: added },
        select: { createdAt: true, firstName: true, lastName: true, phone: true, group: { select: { name: true, leader: { select: { firstName: true, lastName: true } } } } },
      })
    : null;
  const ficheUrl = `${await siteOrigin()}/ma-fiche`;
  const field = "w-full rounded-2xl border border-ccr-ink/10 bg-white px-4 py-2.5 text-base outline-none focus:border-ccr-gold md:text-sm";
  return (
    <Card className="mb-6">
      <div id="nouveau" className="scroll-mt-24" />
      {m ? (
        <div className="mb-4 rounded-2xl border-l-4 border-ccr-sky bg-ccr-sky/10 px-4 py-3 text-sm">
          <p className="font-semibold">
            {known ? `${m.firstName} ${m.lastName} était déjà dans la base : marqué(e) présent(e).` : `${m.firstName} ${m.lastName} est ajouté(e) et marqué(e) présent(e).`}
          </p>
          {!known ? (
            <p className="mt-0.5 text-ccr-ink/70">
              {m.group ? `Suivi confié à ${m.group.leader ? `${m.group.leader.firstName} ${m.group.leader.lastName}` : m.group.name} (tâche envoyée).` : "Suivi : à confier depuis la page Suivi."}
            </p>
          ) : null}
          {/* Le numéro ne s'affiche que pour une fiche qu'on vient de créer. */}
          {m.phone && Date.now() - +m.createdAt < 30 * 60000 ? (
            <a
              href={waLink(m.phone, `Bonjour ${m.firstName}, bienvenue à CCR Casablanca ! Pour mieux te connaître et t'accompagner, peux-tu remplir ta fiche (2 minutes) : ${ficheUrl}`)}
              target="_blank"
              rel="noopener noreferrer"
              className={`mt-2 inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold ${WA_BUTTON}`}
            >
              <WhatsAppGlyph className="h-3.5 w-3.5" /> Lui envoyer le lien « Ma fiche »
            </a>
          ) : null}
        </div>
      ) : null}
      {editable ? (
        <details open={!!error}>
          <summary className="cursor-pointer list-none">
            <span className="flex items-center justify-between gap-3">
              <span>
                <span className="block font-display text-lg font-bold">Un nouveau venu ?</span>
                <span className="block text-sm text-ccr-ink/70">Ajoutez-le en 10 secondes : il est marqué présent et confié au suivi.</span>
              </span>
              <span className="shrink-0 whitespace-nowrap rounded-full bg-ccr-ink px-4 py-2 text-sm font-semibold text-ccr-cream">+ Ajouter</span>
            </span>
          </summary>
          {error && NEWCOMER_ERRORS[error] ? <p className="mt-3 text-sm text-ccr-magenta">{NEWCOMER_ERRORS[error]}</p> : null}
          <form action={addNewcomer} className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_auto_auto] lg:items-end">
            <input type="hidden" name="eventId" value={eventId} />
            <label className="block text-sm font-semibold">Prénom *<input name="firstName" required className={`mt-1 ${field}`} /></label>
            <label className="block text-sm font-semibold">Nom<input name="lastName" className={`mt-1 ${field}`} /></label>
            <label className="block text-sm font-semibold">Téléphone <span className="font-normal text-ccr-ink/70">(pour un enfant : celui du parent)</span><input name="phone" type="tel" placeholder="06 12 34 56 78" className={`mt-1 ${field}`} /></label>
            <fieldset className="flex gap-1.5">
              <legend className="mb-1 text-sm font-semibold">C&rsquo;est *</legend>
              {(childrenOnly ? [["CHILD", "Un enfant"]] : [["MAN", "Un homme"], ["WOMAN", "Une femme"], ["CHILD", "Un enfant"]]).map(([v, l]) => (
                <label key={v} className="cursor-pointer">
                  <input type="radio" name="category" value={v} required className="peer sr-only" />
                  <span className="block rounded-full border border-ccr-ink/15 px-3 py-2.5 text-xs font-semibold peer-checked:border-ccr-ink peer-checked:bg-ccr-ink peer-checked:text-ccr-cream">{l}</span>
                </label>
              ))}
            </fieldset>
            <Button type="submit">Ajouter</Button>
          </form>
        </details>
      ) : null}
    </Card>
  );
}
