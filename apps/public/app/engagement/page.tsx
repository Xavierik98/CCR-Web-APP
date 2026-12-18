import type { Metadata } from "next";
import { CampaignList } from "../_components/campaign-list";
import { getCampagnes } from "../_data/engagements";
import { PageHero } from "../_components/page-hero";

export const metadata: Metadata = {
  title: "Prendre un engagement",
  description: "Campagnes de la communauté CCR Famille Casablanca auxquelles vous pouvez vous engager.",
};

export default async function EngagementsPage() {
  const campagnes = await getCampagnes();
  return (
    <main className="bg-ccr-cream">
      <PageHero image="/images/fonds/engagement.jpg" tint="magenta" eyebrow="Soutenir l’œuvre" title="Prendre un engagement" subtitle="Choisissez la campagne que vous souhaitez soutenir : chaque engagement, petit ou grand, fait avancer l’œuvre." />
      <div className="relative z-10 mx-auto -mt-16 max-w-3xl px-4 pb-16 sm:px-6">
        {campagnes.length === 0 ? (
          <p className="rounded-3xl bg-white p-6 text-center text-sm text-ccr-ink/60 shadow-[0_20px_50px_-30px_rgba(32,28,22,0.45)]">Aucune campagne ouverte pour le moment. Revenez bientôt, ou faites un don libre depuis la page « Faire un don ».</p>
        ) : (
          <CampaignList campagnes={campagnes} />
        )}
      </div>
    </main>
  );
}
