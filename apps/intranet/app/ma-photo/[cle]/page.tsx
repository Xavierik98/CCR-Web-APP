import { prisma } from "@ccr/database";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { BadgeBack, BadgeFront } from "@/components/badge-card";
import { PhotoQuick } from "@/components/photo-quick";
import { PrintButton } from "@/components/print-button";
import { buildBadge } from "@/lib/badges";
import { memberFromPhotoKey } from "@/lib/photo-link";
import { saveMyPhoto } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Mon badge | CCR Famille", robots: { index: false, follow: false } };

// Page personnelle ouverte depuis le lien envoyé sur WhatsApp : le membre
// ajoute sa photo (directement sur son badge) et télécharge SON badge,
// et seulement le sien.
export default async function MaPhotoPage({ params }: { params: Promise<{ cle: string }> }) {
  const { cle } = await params;
  const id = memberFromPhotoKey(cle);
  const m = id ? await prisma.member.findUnique({ where: { id }, select: { firstName: true, lastName: true, photoUrl: true } }) : null;
  if (!m) notFound();
  const memberships = await prisma.departmentMembership.findMany({ where: { memberId: id! }, select: { id: true }, orderBy: { department: { name: "asc" } } });
  const badges = (await Promise.all(memberships.map((x) => buildBadge(x.id)))).filter((b) => b !== null);
  return (
    <main className="min-h-dvh bg-ccr-cream px-5 py-10 print:bg-white print:p-0">
      <div className="mx-auto max-w-md print:hidden">
        <div className="flex items-center gap-3">
          <Image src="/logo-ccr-famille.png" alt="CCR Famille" width={36} height={64} className="h-14 w-auto" />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-ccr-gold-deep">Badge CCR</p>
            <h1 className="font-display text-3xl font-black">Shalom {m.firstName}</h1>
          </div>
        </div>
        <div className="mt-6 overflow-hidden rounded-3xl bg-white shadow-[0_20px_50px_-30px_rgba(32,28,22,0.45)]">
          <div className="h-1.5 bg-ccr-spectrum" />
          <div className="p-6">
            <p className="text-sm text-ccr-ink/70">Ajoutez votre photo : elle apparaît tout de suite sur votre badge ci-dessous. Prenez-la de face, le visage bien visible, devant un mur clair.</p>
            <div className="mt-5">
              <PhotoQuick size="lg" photoUrl={m.photoUrl} initials={`${m.firstName[0] ?? ""}${m.lastName[0] ?? ""}`.toUpperCase()} save={saveMyPhoto.bind(null, cle)} removable={false} />
            </div>
          </div>
        </div>
        {badges.length ? (
          <div className="mt-6 flex flex-col items-center gap-2 text-center">
            <PrintButton label="Télécharger mon badge" />
            <p className="text-xs text-ccr-ink/55">Choisissez « Enregistrer en PDF » pour le garder sur votre téléphone.</p>
          </div>
        ) : null}
      </div>
      {badges.map((b) => (
        <div key={b.code} className="mt-8 print:mt-0">
          {badges.length > 1 ? <p className="mb-3 text-center text-xs font-bold uppercase tracking-[0.3em] text-ccr-ink/40 print:hidden">{b.department}</p> : null}
          <div className="ccr-badge-sheet flex flex-wrap justify-center gap-6 print:gap-4">
            <BadgeFront b={b} />
            <BadgeBack b={b} />
          </div>
        </div>
      ))}
      <p className="mt-8 text-center text-xs text-ccr-ink/45 print:hidden">Centre Chrétien de Restauration · Casablanca</p>
    </main>
  );
}
