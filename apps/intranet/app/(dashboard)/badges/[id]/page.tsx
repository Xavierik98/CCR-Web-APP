import { prisma } from "@ccr/database";
import { notFound, redirect } from "next/navigation";
import { BadgeBack, BadgeFront } from "@/components/badge-card";
import { PhotoQuick } from "@/components/photo-quick";
import { ShareLink } from "@/components/share-link";
import { WA_BUTTON, WhatsAppGlyph } from "@/components/whatsapp-glyph";
import { AutoPrint, PrintButton } from "@/components/print-button";
import { Card, Notice, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { badgeAccess, buildBadge } from "@/lib/badges";
import { photoLink } from "@/lib/photo-link";
import { waLink } from "@/lib/whatsapp";
import { setMemberPhoto } from "../actions";

export const dynamic = "force-dynamic";

export default async function BadgePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ photo?: string; erreur?: string; imprimer?: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  const { photo, erreur, imprimer } = await searchParams;
  // Le responsable du département ou la personne elle-même, personne d'autre.
  const access = await badgeAccess(user, id);
  if (!access) redirect("/badges");
  const b = await buildBadge(id);
  if (!b) notFound();
  const manage = access === "manage";
  const isSelf = access === "self" || (await prisma.user.findUnique({ where: { id: user.id }, select: { memberId: true } }))?.memberId === b.memberId;
  const canPhoto = true;
  const member = await prisma.member.findUnique({ where: { id: b.memberId }, select: { phone: true } });
  const phone = member?.phone ?? null;
  const link = await photoLink(b.memberId);
  const photoMessage = `Shalom ${b.firstName}, voici ton badge CCR (${b.department}) : ajoute ta photo (de face, visage bien visible, devant un mur clair) puis télécharge-le ici.\n${link}`;
  return (
    <>
      {imprimer ? <AutoPrint /> : null}
      <div className="print:hidden">
        <PageHeader title={isSelf ? "Mon badge" : `Badge de ${b.firstName} ${b.lastName}`} subtitle={`${b.department} · ${b.code}`} back={{ href: "/badges", label: "Badges" }} action={<PrintButton label="Télécharger ou imprimer" />} />
        {photo ? <Notice>Photo enregistrée.</Notice> : null}
        {erreur === "droit" ? <Notice tone="magenta">Seul le responsable du département peut changer la photo.</Notice> : null}
      </div>
      <div className="ccr-badge-sheet flex flex-wrap justify-center gap-8 print:gap-4">
        <div className="text-center">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-ccr-ink/40 print:hidden">Recto</p>
          <BadgeFront b={b} />
        </div>
        <div className="text-center">
          <p className="mb-2 text-xs font-bold uppercase tracking-[0.3em] text-ccr-ink/40 print:hidden">Verso</p>
          <BadgeBack b={b} />
        </div>
      </div>
      {canPhoto ? (
        <Card className="mx-auto mt-8 max-w-xl scroll-mt-24 print:hidden">
          <span id="photo" />
          <h2 className="font-display text-lg font-bold">Photo du badge</h2>
          <div className="mt-4">
            <PhotoQuick size="lg" photoUrl={b.photoUrl} initials={`${b.firstName[0] ?? ""}${b.lastName[0] ?? ""}`.toUpperCase()} save={setMemberPhoto.bind(null, b.memberId)} />
          </div>
          {manage && !isSelf ? (
          <div className="mt-5 border-t border-ccr-ink/5 pt-4">
            <p className="text-sm font-semibold">Ou {b.firstName} l&rsquo;ajoute lui-même</p>
            <p className="mt-1 text-xs text-ccr-ink/55">Un lien personnel : {b.firstName} prend sa photo avec son téléphone, elle arrive aussitôt sur ce badge.</p>
            <div className="mt-3">
              {phone ? (
                <a href={waLink(phone, photoMessage)} target="_blank" rel="noreferrer" className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold ${WA_BUTTON}`}>
                  <WhatsAppGlyph /> Envoyer le lien photo à {b.firstName}
                </a>
              ) : (
                <ShareLink url={link} message={photoMessage.replace(`\n${link}`, "")} />
              )}
            </div>
          </div>
          ) : null}
        </Card>
      ) : null}
    </>
  );
}
