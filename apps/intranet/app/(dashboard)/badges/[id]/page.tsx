import { prisma } from "@ccr/database";
import { notFound, redirect } from "next/navigation";
import { BadgeBack, BadgeFront } from "@/components/badge-card";
import { PhotoQuick } from "@/components/photo-quick";
import { ShareLink } from "@/components/share-link";
import { WA_BUTTON, WhatsAppGlyph } from "@/components/whatsapp-glyph";
import { AutoPrint, PrintButton } from "@/components/print-button";
import { Card, Notice, PageHeader } from "@/components/ui";
import { canEdit, requireAccess } from "@/lib/auth";
import { buildBadge } from "@/lib/badges";
import { canManageDepartment, visibleDepartmentIds } from "@/lib/department-programme";
import { photoLink } from "@/lib/photo-link";
import { waLink } from "@/lib/whatsapp";
import { setMemberPhoto } from "../actions";

export const dynamic = "force-dynamic";

export default async function BadgePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ photo?: string; erreur?: string; imprimer?: string }> }) {
  const user = await requireAccess("departements");
  const { id } = await params;
  const { photo, erreur, imprimer } = await searchParams;
  const b = await buildBadge(id);
  if (!b) notFound();
  const visible = await visibleDepartmentIds(user);
  if (visible !== "all" && !visible.includes(b.departmentId)) redirect("/badges");
  const canPhoto = canEdit(user.role, "membres") || (await canManageDepartment(user, b.departmentId));
  const member = await prisma.member.findUnique({ where: { id: b.memberId }, select: { phone: true } });
  const phone = member?.phone ?? null;
  const link = await photoLink(b.memberId);
  const photoMessage = `Shalom ${b.firstName}, pour ton badge CCR (${b.department}), ajoute ta photo ici : de face, visage bien visible, devant un mur clair.\n${link}`;
  return (
    <>
      {imprimer ? <AutoPrint /> : null}
      <div className="print:hidden">
        <PageHeader title={`Badge de ${b.firstName} ${b.lastName}`} subtitle={`${b.department} · ${b.code}`} back={{ href: "/badges", label: "Badges" }} action={<PrintButton label="Imprimer le badge" />} />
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
        </Card>
      ) : null}
    </>
  );
}
