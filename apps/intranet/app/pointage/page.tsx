import type { Metadata } from "next";
import Image from "next/image";
import { currentService } from "@/lib/self-checkin";
import { CheckIn } from "./checkin";

export const metadata: Metadata = { title: "Je suis présent(e) | CCR Casablanca", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

// Page ouverte par le QR code de présence (accueil, protocole) : sans
// connexion, chacun retrouve son nom et valide sa présence au rassemblement du jour.
export default async function PointagePublicPage({ searchParams }: { searchParams: Promise<{ par?: string }> }) {
  const { par } = await searchParams;
  const event = await currentService();
  const when = event?.startAt.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Casablanca" });
  return (
    <main className="min-h-screen bg-gradient-to-br from-ccr-cream via-white to-ccr-cream">
      <div className="relative bg-ccr-ink px-6 pb-20 pt-10 text-ccr-cream">
        <div className="mx-auto flex max-w-md items-center gap-4">
          <Image src="/logo-ccr-famille.png" alt="CCR Casablanca" width={40} height={70} className="h-14 w-auto" />
          <div>
            <h1 className="font-display text-3xl font-black">Je suis présent(e)</h1>
            <p className="text-sm text-ccr-cream/70 first-letter:uppercase">{event ? `${event.title}, ${when}` : "CCR Casablanca"}</p>
          </div>
        </div>
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-ccr-spectrum" />
      </div>
      <div className="relative z-10 mx-auto -mt-10 max-w-md px-4 pb-12">
        <CheckIn via={par && /^[\w-]{1,40}$/.test(par) ? par : undefined} />
      </div>
    </main>
  );
}
