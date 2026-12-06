import { prisma } from "@ccr/database";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { AnnouncementPublish } from "@/components/announcement-publish";
import { ConfirmButton } from "@/components/confirm-button";
import { siteOrigin } from "@/lib/tasks";
import { Badge, Button, Card, Notice, PageHeader } from "@/components/ui";
import { WhatsAppPreview } from "@/components/whatsapp-preview";
import { requireUser } from "@/lib/auth";
import { canManageAnnouncements } from "@/lib/announcements";
import { cancelAnnouncement } from "../actions";
import { AnnouncementForm } from "../form";

export const dynamic = "force-dynamic";

const STATUS = {
  SCHEDULED: { label: "Programmée", tone: "sky" },
  REMINDED: { label: "À publier maintenant", tone: "magenta" },
  PUBLISHED: { label: "Publiée", tone: "blue" },
  CANCELLED: { label: "Annulée", tone: "neutral" },
} as const;

const when = (d: Date) =>
  d.toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Casablanca" });

export default async function AnnoncePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ modifier?: string; erreur?: string }> }) {
  const user = await requireUser();
  if (!(await canManageAnnouncements(user))) redirect("/tableau-de-bord?erreur=role");
  const { id } = await params;
  const { modifier, erreur } = await searchParams;
  const a = await prisma.announcement.findUnique({ where: { id } });
  if (!a) notFound();
  const st = STATUS[a.status];
  // QR code de cette page : on l'ouvre sur le téléphone pour publier en un envoi.
  const phoneQr = await QRCode.toString(`${await siteOrigin()}/annonces/${a.id}`, { type: "svg", margin: 0, color: { dark: "#201C16", light: "#FFFFFF" } });
  const groupUrl = (await prisma.departmentSetting.findFirst({ where: { announceGroupUrl: { not: null }, department: { name: { contains: "communication", mode: "insensitive" } } }, select: { announceGroupUrl: true } }))?.announceGroupUrl ?? null;
  const local = (d: Date) => d.toLocaleString("sv-SE", { timeZone: "Africa/Casablanca" });

  if (modifier && (a.status === "SCHEDULED" || a.status === "REMINDED")) {
    return (
      <>
        <PageHeader title="Modifier l'annonce" back={{ href: `/annonces/${a.id}`, label: a.title }} />
        {erreur === "crochets" ? <Notice tone="magenta">Remplacez d&rsquo;abord le texte entre crochets (par exemple « [collez ici le lien Zoom] ») par la vraie information.</Notice> : null}
      {erreur === "media" ? <Notice tone="magenta">Choisissez une image <strong>ou</strong> un audio : dans WhatsApp, un message ne porte qu&rsquo;une pièce jointe avec sa légende.</Notice> : null}
        {erreur === "contenu" ? <Notice tone="magenta">Indiquez un titre et le texte de l&rsquo;annonce.</Notice> : null}
        {erreur === "date" ? <Notice tone="magenta">Indiquez le jour et l&rsquo;heure de publication.</Notice> : null}
        <AnnouncementForm initial={{ id: a.id, title: a.title, body: a.body, images: a.images, audioUrl: a.audioUrl, date: local(a.scheduledAt).slice(0, 10), time: local(a.scheduledAt).slice(11, 16), repeatWeekly: a.repeatWeekly, now: a.status === "REMINDED" }} />
      </>
    );
  }

  return (
    <>
      <PageHeader title={a.title} subtitle={`Prévue le ${when(a.scheduledAt)}${a.repeatWeekly ? ", puis chaque semaine" : ""}.`} back={{ href: "/annonces", label: "Annonces WhatsApp" }} />
      <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
        <Card>
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold">Aperçu</h2>
            <Badge tone={st.tone}>{st.label}</Badge>
          </div>
          {a.audioUrl ? <audio src={a.audioUrl} controls className="mb-3 w-full" /> : null}
          <WhatsAppPreview text={a.body} image={a.audioUrl ? null : a.images[0]} audioName={a.audioUrl ? `${a.title}.mp3` : null} className="max-w-md" />
          {a.images.length > (a.audioUrl ? 0 : 1) ? (
            <p className="mt-2 text-xs text-ccr-ink/50">+ {a.images.length - (a.audioUrl ? 0 : 1)} photo(s) envoyée(s) après, sans texte.</p>
          ) : null}
        </Card>
        <Card>
          {a.status === "PUBLISHED" ? (
            <>
              <p className="mb-4 rounded-2xl bg-ccr-sky/10 px-4 py-3 text-sm">Publiée le {when(a.publishedAt!)}{a.publishedBy ? ` par ${a.publishedBy}` : ""}.</p>
              <h2 className="mb-3 font-display text-lg font-bold">La renvoyer</h2>
              <AnnouncementPublish id={a.id} title={a.title} body={a.body} images={a.images} audioUrl={a.audioUrl} groupUrl={groupUrl} phoneQr={phoneQr} published />
              <form action={cancelAnnouncement} className="mt-6 border-t border-ccr-ink/5 pt-4">
                <input type="hidden" name="id" value={a.id} />
                <ConfirmButton message={"Retirer cette annonce de l'intranet ?\n\nLe message déjà envoyé reste dans WhatsApp : pour l'effacer aussi, appui long sur le message, puis « Supprimer pour tous »."} className="rounded-full border border-ccr-magenta/40 px-5 py-2.5 text-sm font-semibold text-ccr-magenta hover:bg-ccr-magenta/5">
                  Retirer l&rsquo;annonce
                </ConfirmButton>
                <p className="mt-2 text-xs text-ccr-ink/50">Elle disparaît de la liste. Dans WhatsApp, supprimez aussi le message (appui long, « Supprimer pour tous »).</p>
              </form>
            </>
          ) : a.status === "CANCELLED" ? (
            <p className="text-sm text-ccr-ink/60">Cette annonce a été annulée.</p>
          ) : (
            <>
              <h2 className="mb-3 font-display text-lg font-bold">{a.status === "REMINDED" ? "C'est l'heure : publiez" : "Publier"}</h2>
              {a.status === "SCHEDULED" ? (
                <p className="mb-3 text-sm text-ccr-ink/60">Le responsable Communication sera prévenu le {when(a.scheduledAt)}. Vous pouvez aussi publier dès maintenant.</p>
              ) : null}
              <AnnouncementPublish id={a.id} title={a.title} body={a.body} images={a.images} audioUrl={a.audioUrl} groupUrl={groupUrl} phoneQr={phoneQr} />
              <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-ccr-ink/5 pt-4">
                <Link href={`/annonces/${a.id}?modifier=1`} className="text-sm font-semibold text-ccr-blue hover:underline">{a.status === "REMINDED" ? "Modifier (texte, image, audio)" : "Modifier"}</Link>
                <form action={cancelAnnouncement}>
                  <input type="hidden" name="id" value={a.id} />
                  <Button type="submit" variant="danger">Annuler l&rsquo;annonce</Button>
                </form>
              </div>
            </>
          )}
        </Card>
      </div>
    </>
  );
}
