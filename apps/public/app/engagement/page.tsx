import type { Metadata } from "next";
import { CampaignList } from "../_components/campaign-list";
import { getCampagnes } from "../_data/engagements";

export const metadata: Metadata = {
  title: "Prendre un engagement",
  description: "Campagnes de l'église CCR Famille Casablanca auxquelles vous pouvez vous engager.",
};

export default async function EngagementsPage() {
  const campagnes = await getCampagnes();
  return (
    <main className="bg-ccr-cream">
      <section className="bg-ccr-ink px-5 pb-16 pt-12 text-ccr-cream sm:px-6">
        <div className="mx-auto max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-ccr-gold-light">Soutenir l&rsquo;œuvre</p>
          <h1 className="mt-2 font-display text-3xl font-black sm:text-5xl">Prendre un engagement</h1>
          <p className="mt-3 text-sm text-ccr-cream/75 sm:text-base">Choisissez la campagne que vous souhaitez soutenir.</p>
        </div>
      </section>
      <div className="mx-auto -mt-8 max-w-3xl px-4 pb-16 sm:px-6">
        {campagnes.length === 0 ? (
          <p className="rounded-3xl bg-white p-6 text-center text-sm text-ccr-ink/60">Aucune campagne ouverte pour le moment.</p>
        ) : (
          <CampaignList campagnes={campagnes} />
        )}
      </div>
    </main>
  );
}
