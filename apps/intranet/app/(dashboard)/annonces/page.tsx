import { prisma } from "@ccr/database";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge, Card, Notice, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { canManageAnnouncements } from "@/lib/announcements";
import { AnnouncementForm } from "./form";

export const dynamic = "force-dynamic";

const when = (d: Date) =>
  d.toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Casablanca" });

// Annonces du canal WhatsApp de la communauté, programmées à l'avance.
export default async function AnnoncesPage({ searchParams }: { searchParams: Promise<{ enregistre?: string; annule?: string; retiree?: string; erreur?: string; modele?: string }> }) {
  const user = await requireUser();
  if (!(await canManageAnnouncements(user))) redirect("/tableau-de-bord?erreur=role");
  const { enregistre, annule, retiree, erreur, modele } = await searchParams;
  const [aPublier, aVenir, publiees, meeting] = await Promise.all([
    prisma.announcement.findMany({ where: { status: "REMINDED" }, orderBy: { scheduledAt: "asc" } }),
    prisma.announcement.findMany({ where: { status: "SCHEDULED" }, orderBy: { scheduledAt: "asc" } }),
    prisma.announcement.findMany({ where: { status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, take: 15 }),
    // Lien Zoom enregistré par la Communication.
    prisma.departmentSetting.findFirst({ where: { meetingUrl: { not: null }, department: { name: { contains: "communication", mode: "insensitive" } } }, select: { meetingUrl: true } }),
  ]);

  const Item = ({ a, meta }: { a: (typeof aVenir)[number]; meta: string }) => (
    <li>
      <Link href={`/annonces/${a.id}`} className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-ccr-gold/5">
        {a.images[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={a.images[0]} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover" />
        ) : (
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-ccr-spectrum text-lg font-black text-white">{a.title[0]}</span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{a.title}</span>
          <span className="block truncate text-xs text-ccr-ink/55 first-letter:uppercase">{meta}</span>
        </span>
        {a.repeatWeekly ? <Badge tone="sky">Chaque semaine</Badge> : null}
        {a.images.length ? <span className="text-xs text-ccr-ink/45">{a.images.length} photo(s)</span> : null}
        {a.audioUrl ? <Badge tone="gold">Audio</Badge> : null}
      </Link>
    </li>
  );

  return (
    <>
      <PageHeader title="Annonces WhatsApp" subtitle="Préparez les annonces à l'avance. À l'heure choisie, le responsable Communication est prévenu (notification et tâche) et publie dans le canal d'annonces de la communauté en deux touches." />
      {enregistre ? <Notice>Annonce programmée.</Notice> : null}
      {annule ? <Notice>Annonce annulée.</Notice> : null}
      {retiree ? <Notice>Annonce retirée de la liste. Pensez à supprimer aussi le message dans WhatsApp (appui long, « Supprimer pour tous »).</Notice> : null}
      {erreur === "contenu" ? <Notice tone="magenta">Indiquez un titre et le texte de l&rsquo;annonce.</Notice> : null}
      {erreur === "crochets" ? <Notice tone="magenta">Remplacez d&rsquo;abord le texte entre crochets (par exemple « [collez ici le lien Zoom] ») par la vraie information.</Notice> : null}
      {erreur === "media" ? <Notice tone="magenta">Choisissez une image <strong>ou</strong> un audio : dans WhatsApp, un message ne porte qu&rsquo;une pièce jointe avec sa légende.</Notice> : null}
      {erreur === "date" ? <Notice tone="magenta">Indiquez le jour et l&rsquo;heure de publication.</Notice> : null}

      {aPublier.length ? (
        <section className="mb-8">
          <h2 className="mb-3 font-display text-xl font-bold text-ccr-magenta">À publier maintenant</h2>
          <ul className="overflow-hidden rounded-3xl border-2 border-ccr-magenta/30 bg-white divide-y divide-ccr-ink/5">
            {aPublier.map((a) => <Item key={a.id} a={a} meta={`Prévue le ${when(a.scheduledAt)}`} />)}
          </ul>
        </section>
      ) : null}

      <div className="grid gap-8 xl:grid-cols-[1.1fr_1fr]">
        <section>
          <h2 className="mb-3 font-display text-xl font-bold">Programmer une annonce</h2>
          <AnnouncementForm initial={null} modele={modele} meetingUrl={meeting?.meetingUrl} />
        </section>
        <section className="space-y-8">
          <div>
            <h2 className="mb-3 font-display text-xl font-bold">À venir</h2>
            {aVenir.length ? (
              <ul className="overflow-hidden rounded-3xl border border-ccr-ink/5 bg-white divide-y divide-ccr-ink/5">
                {aVenir.map((a) => <Item key={a.id} a={a} meta={when(a.scheduledAt)} />)}
              </ul>
            ) : (
              <Card><p className="text-sm text-ccr-ink/55">Aucune annonce programmée.</p></Card>
            )}
          </div>
          <div>
            <h2 className="mb-3 font-display text-xl font-bold">Déjà publiées</h2>
            {publiees.length ? (
              <ul className="overflow-hidden rounded-3xl border border-ccr-ink/5 bg-white divide-y divide-ccr-ink/5">
                {publiees.map((a) => <Item key={a.id} a={a} meta={`Publiée le ${when(a.publishedAt!)}${a.publishedBy ? ` par ${a.publishedBy}` : ""}`} />)}
              </ul>
            ) : (
              <Card><p className="text-sm text-ccr-ink/55">Rien de publié pour l&rsquo;instant.</p></Card>
            )}
          </div>
        </section>
      </div>
    </>
  );
}
