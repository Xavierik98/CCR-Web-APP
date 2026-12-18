import type { Metadata } from "next";
import { Suspense } from "react";
import { DEPARTEMENTS } from "../_data/departements";
import { BesoinForm } from "./_components/besoin-form";
import { PageHero } from "../_components/page-hero";

export const metadata: Metadata = {
  title: "La communauté a un besoin",
  description:
    "Proposez votre savoir-faire, votre disponibilité ou une solution à CCR Famille Casablanca.",
};

// Inspiré de servir.egliseicc.com/mon-eglise-a-un-besoin/. Formulaire statique
// pour l'instant : la réception des demandes (e-mail ou module intranet dédié)
// reste à câbler une fois le canal choisi. Sert à la fois à rejoindre un
// département (présélectionné via ?departement=) et à proposer une solution
// ou une aide plus générale que vous identifiez.
export default function MonEgliseAUnBesoinPage() {
  return (
    <main className="bg-ccr-cream">
      <PageHero
        image="/images/fonds/besoin.jpg"
        tint="sky"
        eyebrow="Servir ensemble"
        title="La communauté a un besoin"
        subtitle="Vous avez un savoir-faire, une ressource ou une solution à proposer ? Pour rejoindre un département ou répondre à un besoin identifié, dites-le-nous : un responsable vous recontactera."
      />
      <div className="relative mx-auto -mt-16 max-w-2xl px-4 pb-16 sm:px-6">
        <div className="rounded-3xl border border-white/70 bg-white p-6 shadow-[0_20px_50px_-30px_rgba(32,28,22,0.45)] md:p-8">
          <Suspense fallback={null}>
            <BesoinForm departements={DEPARTEMENTS} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
