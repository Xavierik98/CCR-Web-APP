import { prisma } from "@ccr/database";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PhotoQuick } from "@/components/photo-quick";
import { memberFromPhotoKey } from "@/lib/photo-link";
import { saveMyPhoto } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Ma photo de badge | CCR Famille", robots: { index: false, follow: false } };

// Page ouverte depuis le lien envoyé sur WhatsApp : la photo prise ici va
// directement sur le badge du membre.
export default async function MaPhotoPage({ params }: { params: Promise<{ cle: string }> }) {
  const { cle } = await params;
  const id = memberFromPhotoKey(cle);
  const m = id ? await prisma.member.findUnique({ where: { id }, select: { firstName: true, lastName: true, photoUrl: true } }) : null;
  if (!m) notFound();
  return (
    <main className="min-h-dvh bg-ccr-cream px-5 py-10">
      <div className="mx-auto max-w-md">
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
            <p className="text-sm text-ccr-ink/70">Ajoutez votre photo : elle sera imprimée sur votre badge. Prenez-la de face, le visage bien visible, devant un mur clair.</p>
            <div className="mt-5">
              <PhotoQuick size="lg" photoUrl={m.photoUrl} initials={`${m.firstName[0] ?? ""}${m.lastName[0] ?? ""}`.toUpperCase()} save={saveMyPhoto.bind(null, cle)} removable={false} />
            </div>
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-ccr-ink/45">Centre Chrétien de Restauration · Casablanca</p>
      </div>
    </main>
  );
}
