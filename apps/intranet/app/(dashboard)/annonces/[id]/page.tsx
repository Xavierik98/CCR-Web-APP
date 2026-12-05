import { prisma } from "@ccr/database";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AnnouncementPublish } from "@/components/announcement-publish";
import { Badge, Button, Card, PageHeader } from "@/components/ui";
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

export default async function AnnoncePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ modifier?: string }> }) {
  const user = await requireUser();
  if (!(await canManageAnnouncements(user))) redirect("/tableau-de-bord?erreur=role");
  const { id } = await params;
  const { modifier } = await searchParams;
  const a = await prisma.announcement.findUnique({ where: { id } });
  if (!a) notFound();
  const st = STATUS[a.status];
  const local = (d: Date) => d.toLocaleString("sv-SE", { timeZone: "Africa/Casablanca" });

  if (modifier && a.status === "SCHEDULED") {
    return (
      <>
        <PageHeader title="Modifier l'annonce" back={{ href: `/annonces/${a.id}`, label: a.title }} />
        <AnnouncementForm initial={{ id: a.id, title: a.title, body: a.body, images: a.images, audioUrl: a.audioUrl, date: local(a.scheduledAt).slice(0, 10), time: local(a.scheduledAt).slice(11, 16), repeatWeekly: a.repeatWeekly }} />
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
          {a.images.length ? (
            <div className={`mb-3 grid gap-2 ${a.images.length > 1 ? "grid-cols-2" : ""}`}>
              {a.images.map((src, i) => (
                <a key={src} href={src} download={`annonce-${i + 1}`} target="_blank" rel="noreferrer" title="Télécharger la photo">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src} alt={`Photo ${i + 1}`} className="aspect-square w-full rounded-2xl object-cover" />
                </a>
              ))}
            </div>
          ) : null}
          {a.audioUrl ? <audio src={a.audioUrl} controls className="mb-3 w-full" /> : null}
          <WhatsAppPreview text={a.body} />
        </Card>
        <Card>
          {a.status === "PUBLISHED" ? (
            <p className="text-sm">Publiée le {when(a.publishedAt!)}{a.publishedBy ? ` par ${a.publishedBy}` : ""}.</p>
          ) : a.status === "CANCELLED" ? (
            <p className="text-sm text-ccr-ink/60">Cette annonce a été annulée.</p>
          ) : (
            <>
              <h2 className="mb-3 font-display text-lg font-bold">{a.status === "REMINDED" ? "C'est l'heure : publiez" : "Publier"}</h2>
              {a.status === "SCHEDULED" ? (
                <p className="mb-3 text-sm text-ccr-ink/60">Le responsable Communication sera prévenu le {when(a.scheduledAt)}. Vous pouvez aussi publier dès maintenant.</p>
              ) : null}
              <AnnouncementPublish id={a.id} body={a.body} images={a.images} audioUrl={a.audioUrl} />
              <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-ccr-ink/5 pt-4">
                {a.status === "SCHEDULED" ? (
                  <Link href={`/annonces/${a.id}?modifier=1`} className="text-sm font-semibold text-ccr-blue hover:underline">Modifier</Link>
                ) : null}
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
