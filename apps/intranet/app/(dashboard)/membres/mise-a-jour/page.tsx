import Link from "next/link";
import QRCode from "qrcode";
import { ConfirmButton } from "@/components/confirm-button";
import { ShareLink } from "@/components/share-link";
import { Badge, Button, Card, Input, Notice, PageHeader } from "@/components/ui";
import { WA_BUTTON, WhatsAppGlyph } from "@/components/whatsapp-glyph";
import { requireAccess } from "@/lib/auth";
import { UPDATE_LINK, campaignRows, censusSuspended, getCampaign, groupMessage, longDate, personalMessage, type CampaignRow } from "@/lib/campaign";
import { fullName } from "@/lib/labels";
import { waLink } from "@/lib/whatsapp";
import { closeCampaign, deleteNonResponders, reopenCensus, saveCampaign, suspendCensus } from "./actions";

export const dynamic = "force-dynamic";

const ERREURS: Record<string, string> = {
  date: "Choisissez une date limite à venir.",
  droit: "Seul le super administrateur peut supprimer des fiches.",
  tot: "La suppression n'est possible qu'après la date limite.",
  confirmation: "Tapez SUPPRIMER pour confirmer.",
  vide: "Aucune fiche cochée à supprimer.",
  suspendu: "Le recensement est suspendu : aucune fiche ne peut être supprimée.",
};

// Dimanche situé au moins 10 jours plus tard : date limite proposée.
function suggestedEnd() {
  const d = new Date(Date.now() + 10 * 86400000);
  while (d.getUTCDay() !== 0) d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

export default async function CampagnePage({ searchParams }: { searchParams: Promise<{ vue?: string; erreur?: string; enregistre?: string; close?: string; supprime?: string; suspendu?: string; rouvert?: string }> }) {
  const user = await requireAccess("membres", "edit");
  const { vue = "sans-reponse", erreur, enregistre, close, supprime, suspendu, rouvert } = await searchParams;
  const [{ start, end: savedEnd, active }, suspended] = await Promise.all([getCampaign(), censusSuspended()]);
  // Suspendu : pas de date limite qui court, donc ni relance ni suppression.
  const end = suspended ? null : savedEnd;
  const rows = active ? await campaignRows(start) : await campaignRows(null);
  const by = (s: CampaignRow["status"]) => rows.filter((r) => r.status === s);
  const target = rows.filter((r) => r.status !== "complet");
  const answered = [...by("repondu"), ...by("attente")];
  const silent = by("sans-reponse");
  const noPhone = silent.filter((r) => !r.phone);
  const over = !!end && Date.now() >= end.getTime();
  const pct = target.length ? Math.round((answered.length / target.length) * 100) : 100;
  const qrSvg = await QRCode.toString(UPDATE_LINK, { type: "svg", margin: 0, errorCorrectionLevel: "Q", color: { dark: "#201C16", light: "#FFFFFF" } });
  const qrPng = await QRCode.toDataURL(UPDATE_LINK, { width: 1200, margin: 3, errorCorrectionLevel: "Q", color: { dark: "#201C16", light: "#FFFFFF" } });
  const tab = (key: string, label: string, n: number) => (
    <Link href={`?vue=${key}`} className={`rounded-full px-4 py-2 text-sm font-semibold ${vue === key ? "bg-ccr-ink text-ccr-cream" : "bg-white text-ccr-ink/70 hover:text-ccr-ink"}`}>
      {label} <span className="opacity-60">{n}</span>
    </Link>
  );
  const list = vue === "repondu" ? answered : vue === "sans-telephone" ? noPhone : vue === "complet" ? by("complet") : silent;

  return (
    <>
      <PageHeader
        title="Mise à jour des fiches"
        subtitle="Chacun complète sa fiche avec « Ma fiche ». À la date limite, vous décidez de retirer les fiches restées sans réponse."
        back={{ href: "/membres", label: "Membres" }}
      />
      {enregistre ? <Notice>Campagne enregistrée.</Notice> : null}
      {close ? <Notice>Campagne close.</Notice> : null}
      {supprime ? <Notice>{supprime} fiche(s) supprimée(s).</Notice> : null}
      {suspendu ? <Notice>Recensement suspendu.</Notice> : null}
      {rouvert ? <Notice>Recensement rouvert : la nouvelle date limite est enregistrée.</Notice> : null}
      {suspended ? (
        <Card className="mb-6 border-ccr-sky/40 bg-ccr-sky/10">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-ccr-blue">Recensement suspendu</p>
          <h2 className="mt-1 font-display text-2xl font-bold">Formulaire en cours de validation</h2>
          <p className="mt-1 text-sm text-ccr-ink/70">
            Le parcours « Je suis déjà membre » est fermé, les relances et la suppression sont désactivées. Seuls les nouveaux venus peuvent envoyer leur fiche. Faites relire le formulaire aux responsables avec l&rsquo;aperçu, puis rouvrez avec une nouvelle date limite.
          </p>
          <div className="mt-4 flex flex-wrap items-end gap-3">
            <a href="/ma-fiche?apercu=1" target="_blank" rel="noreferrer" className="rounded-full border border-ccr-ink/15 bg-white px-5 py-2.5 text-sm font-semibold hover:border-ccr-ink">Voir l&rsquo;aperçu du formulaire</a>
            <form action={reopenCensus} className="flex flex-wrap items-end gap-2">
              <label className="block text-sm font-semibold">Nouvelle date limite<Input name="fin" type="date" required defaultValue={suggestedEnd()} className="mt-1" /></label>
              <ConfirmButton message="Le formulaire a-t-il été validé par les responsables ? Il sera rouvert à tous les membres." className="rounded-full bg-ccr-ink px-5 py-2.5 text-sm font-semibold text-ccr-cream">Rouvrir le recensement</ConfirmButton>
            </form>
          </div>
        </Card>
      ) : null}
      {erreur && ERREURS[erreur] ? <Notice tone="magenta">{ERREURS[erreur]}</Notice> : null}

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          {suspended ? (
            <>
              <h2 className="font-display text-2xl font-bold">Campagne gelée</h2>
              <p className="mt-1 text-sm text-ccr-ink/70">{active && start ? `Lancée le ${longDate(start)}. ` : ""}La date limite reprendra à la réouverture.</p>
            </>
          ) : active && end ? (
            <>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-ccr-gold-deep">{over ? "Date limite passée" : "Campagne en cours"}</p>
              <h2 className="mt-1 font-display text-2xl font-bold">Jusqu&rsquo;au {longDate(end)}</h2>
              <p className="text-sm text-ccr-ink/70">Lancée le {longDate(start!)}.</p>
              <div className="mt-5 h-3 overflow-hidden rounded-full bg-ccr-ink/10">
                <div className="h-full rounded-full bg-gradient-to-r from-ccr-sky via-ccr-magenta to-ccr-orange" style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ["À compléter", target.length, "text-ccr-ink"],
                  ["Ont répondu", answered.length, "text-ccr-blue"],
                  ["Sans réponse", silent.length, "text-ccr-magenta"],
                  ["Sans téléphone", noPhone.length, "text-ccr-gold-deep"],
                ].map(([l, n, c]) => (
                  <div key={l as string} className="rounded-2xl bg-ccr-cream px-3 py-3">
                    <p className={`font-display text-3xl font-black ${c}`}>{n as number}</p>
                    <p className="text-xs text-ccr-ink/70">{l as string}</p>
                  </div>
                ))}
              </div>
              <form action={saveCampaign} className="mt-5 flex flex-wrap items-end gap-2">
                <label className="block text-sm font-semibold">Changer la date limite<Input name="fin" type="date" defaultValue={end.toISOString().slice(0, 10)} className="mt-1" /></label>
                <Button type="submit" variant="secondary">Enregistrer</Button>
              </form>
              <form action={suspendCensus} className="mt-3">
                <ConfirmButton message="Suspendre le recensement le temps de faire valider le formulaire ?" className="text-xs font-semibold text-ccr-blue hover:text-ccr-ink">Suspendre le recensement</ConfirmButton>
              </form>
              <form action={closeCampaign} className="mt-3">
                <ConfirmButton message="Clore la campagne ? Les compteurs repartiront de zéro." className="text-xs font-semibold text-ccr-ink/70 hover:text-ccr-ink">Clore la campagne</ConfirmButton>
              </form>
            </>
          ) : (
            <>
              <h2 className="font-display text-2xl font-bold">Lancer la campagne</h2>
              <p className="mt-1 text-sm text-ccr-ink/70">{target.length} adulte(s) ont une fiche incomplète. Choisissez la date limite (une à deux semaines) : un dimanche permet de le rappeler au rassemblement.</p>
              <form action={saveCampaign} className="mt-4 flex flex-wrap items-end gap-2">
                <label className="block text-sm font-semibold">Date limite<Input name="fin" type="date" required defaultValue={suggestedEnd()} className="mt-1" /></label>
                <Button type="submit">Lancer la campagne</Button>
              </form>
            </>
          )}
        </Card>

        <Card>
          <h2 className="font-display text-lg font-bold">À partager à tous</h2>
          <div className="mt-3 flex items-center gap-4">
            {/* SVG produit côté serveur par la bibliothèque qrcode. */}
            <div className="h-32 w-32 shrink-0 rounded-2xl border border-ccr-ink/10 bg-white p-2.5" dangerouslySetInnerHTML={{ __html: qrSvg }} />
            <div className="min-w-0 text-sm">
              <p className="break-all font-semibold">{UPDATE_LINK.replace("https://", "")}</p>
              <a href={qrPng} download="QR-mise-a-jour-CCR.png" className="mt-2 inline-block rounded-full border border-ccr-ink/15 bg-white px-4 py-2 text-xs font-semibold hover:border-ccr-ink">Télécharger le QR code</a>
            </div>
          </div>
          {end ? <div className="mt-4"><ShareLink url={UPDATE_LINK} message={groupMessage(end).replace(`\n${UPDATE_LINK}`, "")} /></div> : <p className="mt-3 text-xs text-ccr-ink/70">{suspended ? "Le message pour le groupe reviendra à la réouverture du recensement. Ne partagez pas le lien d'ici là." : "Le message pour le groupe apparaît une fois la campagne lancée."}</p>}
        </Card>
      </div>

      <div className="mt-8 flex flex-wrap gap-2">
        {tab("sans-reponse", "Sans réponse", silent.length)}
        {tab("sans-telephone", "Sans téléphone", noPhone.length)}
        {tab("repondu", "Ont répondu", answered.length)}
        {tab("complet", "Déjà complètes", by("complet").length)}
        {over && !suspended && user.role === "SUPER_ADMIN" ? tab("suppression", "Supprimer les fiches sans réponse", silent.filter((r) => !r.protectedReason).length) : null}
      </div>

      {vue === "suppression" ? (
        over && !suspended && user.role === "SUPER_ADMIN" ? (
          <Card className="mt-4 border-ccr-magenta/30">
            <h2 className="font-display text-lg font-bold text-ccr-magenta">Supprimer les fiches restées sans réponse</h2>
            <p className="mt-1 text-sm text-ccr-ink/65">Décochez les personnes à garder. Les personnes protégées (compte dans l&rsquo;intranet, responsables, fonction pastorale) ne sont jamais supprimées. La suppression est définitive : présences et fiches de ces personnes disparaissent.</p>
            <form action={deleteNonResponders} className="mt-4">
              <ul className="max-h-[28rem] divide-y divide-ccr-ink/5 overflow-auto rounded-2xl border border-ccr-ink/10">
                {silent.map((r) => (
                  <li key={r.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                    {r.protectedReason ? (
                      <Badge tone="sky">Protégé</Badge>
                    ) : (
                      <input type="checkbox" name="ids" value={r.id} defaultChecked className="h-4 w-4 accent-ccr-magenta" />
                    )}
                    <span className="font-semibold">{fullName(r)}</span>
                    <span className="text-xs text-ccr-ink/70">{r.protectedReason ?? `manque : ${r.missing.join(", ")}`}</span>
                  </li>
                ))}
              </ul>
              <label className="mt-4 block text-sm font-semibold">Pour confirmer, tapez SUPPRIMER<Input name="confirmation" autoComplete="off" className="mt-1 max-w-xs" /></label>
              <ConfirmButton message="Supprimer définitivement les fiches cochées ?" className="mt-3 rounded-full bg-ccr-magenta px-6 py-2.5 text-sm font-semibold text-white hover:brightness-110">Supprimer les fiches cochées</ConfirmButton>
            </form>
          </Card>
        ) : (
          <Notice tone="magenta">{ERREURS.tot}</Notice>
        )
      ) : (
        <Card className="mt-4">
          {vue === "sans-reponse" && end ? <p className="mb-3 text-sm text-ccr-ink/70">Touchez « Relancer » : WhatsApp s&rsquo;ouvre avec un message personnel, le lien et la date limite.</p> : null}
          {vue === "sans-telephone" ? <p className="mb-3 text-sm text-ccr-ink/70">Pas de numéro : à prévenir de vive voix au rassemblement, ou par une personne qui les connaît.</p> : null}
          {list.length ? (
            <ul className="divide-y divide-ccr-ink/5">
              {list.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                  <Link href={`/membres/${r.id}`} className="font-semibold hover:text-ccr-magenta">{fullName(r)}</Link>
                  {r.status === "attente" ? <Badge tone="gold">Fiche à valider</Badge> : null}
                  {r.status === "repondu" ? <Badge tone="sky">Répondu</Badge> : null}
                  {r.protectedReason && vue === "sans-reponse" ? <Badge tone="neutral">Protégé</Badge> : null}
                  {r.missing.length && r.status === "sans-reponse" ? <span className="text-xs text-ccr-ink/70">manque : {r.missing.join(", ")}</span> : null}
                  {vue === "sans-reponse" && r.phone && end ? (
                    <a href={waLink(r.phone, personalMessage(r.firstName, end))} target="_blank" rel="noreferrer" className={`ml-auto inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${WA_BUTTON}`}>
                      <WhatsAppGlyph /> Relancer
                    </a>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ccr-ink/70">Personne dans cette liste.</p>
          )}
        </Card>
      )}
    </>
  );
}
