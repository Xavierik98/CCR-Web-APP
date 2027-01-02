import { prisma } from "@ccr/database";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import { AutoRefresh } from "@/components/auto-refresh";
import { requireAccess } from "@/lib/auth";
import { requireAttendance } from "@/lib/children";
import { currentService } from "@/lib/self-checkin";
import { siteOrigin } from "@/lib/tasks";

export const metadata: Metadata = { title: "Écran de présence | CCR Casablanca" };
export const dynamic = "force-dynamic";

// Écran plein format pour le protocole (tablette ou téléphone à l'entrée) :
// le QR code de présence en grand et le nombre de personnes déjà pointées.
// Avec ?type=nouveau : QR code « Ma fiche » des nouveaux venus, montré en fin
// de rassemblement pendant l'entretien d'accueil.
export default async function EcranPresencePage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  const nouveau = type === "nouveau";
  if (nouveau) await requireAccess("fiches");
  else await requireAttendance("view");
  const url = nouveau ? `${await siteOrigin()}/ma-fiche?nouveau=1` : `${await siteOrigin()}/pointage`;
  const [svg, event] = await Promise.all([
    QRCode.toString(url, { type: "svg", margin: 1, color: { dark: "#201C16", light: "#FFFFFF" } }),
    currentService(),
  ]);
  const [parQr, total] = event
    ? await Promise.all([
        prisma.attendance.count({ where: { eventId: event.id, present: true, checkInMethod: "QR_CODE" } }),
        prisma.attendance.count({ where: { eventId: event.id, present: true } }),
      ])
    : [0, 0];
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center gap-6 overflow-hidden bg-ccr-ink px-6 py-10 text-center text-ccr-cream">
      <span aria-hidden="true" className="absolute -left-24 top-10 h-80 w-80 rounded-full bg-ccr-sky/20 blur-3xl" />
      <span aria-hidden="true" className="absolute -right-24 bottom-10 h-80 w-80 rounded-full bg-ccr-magenta/20 blur-3xl" />
      <div className="relative flex items-center gap-3">
        <Image src="/logo-ccr-famille.png" alt="" width={36} height={64} className="h-14 w-auto" />
        <div className="text-left">
          <p className="font-display text-3xl font-black sm:text-5xl">Bienvenue !</p>
          <p className="text-sm text-ccr-cream/70 sm:text-lg">{nouveau ? "Scannez pour faire connaissance" : "Scannez pour enregistrer votre présence"}</p>
        </div>
      </div>
      <div className="relative rounded-[2rem] bg-white p-5 shadow-2xl shadow-black/40">
        <span aria-hidden="true" className="absolute inset-x-6 -top-1 h-2 rounded-full bg-ccr-spectrum" />
        {/* SVG généré côté serveur par la bibliothèque qrcode (aucun contenu saisi par un tiers). */}
        <div className="w-[min(70vw,24rem)]" dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
      <p className="relative max-w-md text-sm text-ccr-cream/70 sm:text-base">
        {nouveau
          ? "Ouvrez l'appareil photo, visez le code et remplissez votre fiche en 2 minutes : une personne de la communauté vous recontactera."
          : "Ouvrez l'appareil photo, visez le code, puis retrouvez votre nom et touchez « Je confirme ma présence »."}
      </p>
      {nouveau ? null : <p className="relative rounded-full bg-ccr-cream/10 px-5 py-2 text-sm">
        {event ? (
          <>
            <span className="font-display text-2xl font-black text-ccr-gold-light">{parQr}</span> pointé(s) par QR code, {total} présent(s) au total
          </>
        ) : (
          "Pointage fermé : il s'ouvre le dimanche de 8h30 à 14h30."
        )}
      </p>}
      <div className="relative flex items-center gap-4 text-ccr-cream/50">
        <AutoRefresh seconds={20} />
        <Link href={nouveau ? "/fiches" : "/presences"} className="text-xs font-semibold hover:text-ccr-cream">Quitter</Link>
      </div>
    </main>
  );
}
