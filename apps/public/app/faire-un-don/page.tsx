import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CampaignList } from "../_components/campaign-list";
import { Icon } from "../_components/icon";
import { Reveal } from "../_components/reveal";
import { RIB, RIB_DISPONIBLE } from "../_data/dons";
import { getCampagnes } from "../_data/engagements";
import { buildWhatsAppLink } from "../_data/whatsapp";
import { FoodIcon } from "../demande-de-soutien/_components/food-icon";
import { GiveCard } from "./_components/give-card";

export const metadata: Metadata = {
  title: "Faire un don",
  description: "Soutenir l'œuvre de CCR Famille Casablanca : offrandes aux rassemblements, virement, engagement mensuel ou ponctuel, dons en nature.",
};

const DENREES = ["Riz", "Huile", "Sucre", "Farine", "Semoule", "Lait"];
const NATURE = buildWhatsAppLink("Bonjour, je souhaite donner des denrées ou des produits de première nécessité pour l'accompagnement social. Quand puis-je les déposer ?");

const QUESTIONS = [
  { q: "À quoi sert mon don ?", r: "Les dîmes, les offrandes, les engagements et les dons en nature font vivre la communauté et son action auprès des familles." },
  { q: "Puis-je rester anonyme ?", r: "Oui. Le formulaire d'engagement propose de rester anonyme : votre nom n'est pas demandé, et votre numéro reste facultatif." },
  { q: "Est-ce que je paie sur ce site ?", r: "Non. Le site ne demande ni carte ni code bancaire. Vous donnez par virement, avec un engagement suivi par la trésorerie, ou en main propre pendant un rassemblement." },
];

// Un seul geste au centre : à gauche la communauté en vrai, à droite le
// montant. Les autres façons de donner viennent plus bas, sans concurrence.
export default async function FaireUnDonPage() {
  const campagnes = await getCampagnes();
  return (
    <main className="bg-ccr-cream">
      <section className="lg:grid lg:min-h-[calc(100svh-6rem)] lg:grid-cols-2">
        <div className="relative h-[46svh] min-h-[19rem] overflow-hidden bg-ccr-ink lg:h-auto">
          <Image src="/images/galerie/photo-13.jpg" alt="Un temps de louange et de prière pendant un rassemblement" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover object-[50%_18%] lg:object-[50%_30%]" />
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ccr-ink/90 via-ccr-ink/25 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 px-5 pb-14 text-ccr-cream sm:px-8 lg:px-12 lg:pb-28">
            <h1 className="max-w-xl font-display text-[2.7rem] font-black leading-[0.98] tracking-[-0.03em] sm:text-6xl xl:text-[4.6rem]">
              Votre don fait <span className="italic text-ccr-gold-light">grandir</span> la famille.
            </h1>
          </div>
        </div>
        <div className="relative z-10 -mt-8 flex items-center rounded-t-[2rem] bg-ccr-cream px-5 pb-14 pt-8 sm:px-10 lg:mt-0 lg:rounded-none lg:px-14 lg:py-14 xl:px-20">
          <div className="mx-auto w-full max-w-[30rem]">
            <GiveCard
              campagnes={campagnes.map(({ id, nom, mensuel }) => ({ id, nom, mensuel }))}
              rib={RIB_DISPONIBLE ? { titulaire: RIB.titulaire!, banque: RIB.banque, numero: RIB.numero! } : null}
            />
          </div>
        </div>
      </section>

      <section className="bg-ccr-ink text-ccr-cream">
        <Reveal className="mx-auto max-w-5xl px-5 py-20 sm:px-8 md:py-32">
          <blockquote className="font-display text-3xl font-bold !leading-[1.2] tracking-tight sm:text-4xl md:text-[3.4rem]">
            « Que chacun donne comme il l&rsquo;a résolu en son cœur, sans tristesse ni contrainte&nbsp;; car Dieu aime celui qui donne <span className="italic text-ccr-gold-light">avec joie</span>. »
            <cite className="mt-8 block font-body text-base font-semibold not-italic tracking-normal text-ccr-cream/75">2 Corinthiens 9:7</cite>
          </blockquote>
        </Reveal>
      </section>

      {campagnes.length ? (
        <section id="campagnes" className="mx-auto grid max-w-6xl scroll-mt-28 gap-8 px-5 pt-16 sm:px-8 md:grid-cols-[0.8fr_1.2fr] md:gap-14 md:pt-28">
          <div>
            <h2 className="font-display text-4xl font-black leading-[1.02] tracking-tight md:text-5xl">Soutenir une campagne</h2>
            <p className="mt-4 max-w-sm text-lg text-ccr-ink/75">Un projet précis, un montant libre, chaque mois ou une seule fois.</p>
          </div>
          <CampaignList campagnes={campagnes} />
        </section>
      ) : null}

      <section className="mx-auto max-w-6xl px-5 py-16 sm:px-8 md:py-28">
        <div className="grid items-center gap-10 md:grid-cols-[0.8fr_1.2fr] md:gap-14">
          <div>
            <h2 className="font-display text-4xl font-black leading-[1.02] tracking-tight md:text-5xl">Donner autre chose que de l&rsquo;argent</h2>
            <p className="mt-4 max-w-sm text-lg text-ccr-ink/75">Un sac de riz, une bouteille d&rsquo;huile : l&rsquo;accompagnement social les remet aux familles qui en ont besoin.</p>
            <a href={NATURE} target="_blank" rel="noopener noreferrer" className="mt-7 inline-flex h-14 items-center gap-2 rounded-full bg-ccr-gold px-7 font-bold text-ccr-ink transition-colors hover:bg-ccr-gold-light">
              <Icon name="whatsapp" className="h-5 w-5" /> Proposer un don
            </a>
          </div>
          <ul className="grid grid-cols-3 overflow-hidden rounded-[2rem] bg-white ring-1 ring-ccr-ink/10">
            {DENREES.map((d, i) => (
              <li key={d} className={`flex flex-col items-center gap-3 px-2 py-8 text-center sm:py-11 ${i % 3 ? "border-l border-ccr-ink/10" : ""} ${i > 2 ? "border-t border-ccr-ink/10" : ""}`}>
                <FoodIcon name={d} className="h-14 w-14 text-ccr-ink sm:h-[4.5rem] sm:w-[4.5rem]" />
                <span className="font-semibold">{d}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-ccr-ink/10 bg-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-16 sm:px-8 md:grid-cols-[0.8fr_1.2fr] md:gap-14 md:py-24">
          <h2 className="font-display text-4xl font-black leading-[1.02] tracking-tight md:text-5xl">Avant de donner</h2>
          <div>
            {QUESTIONS.map((x) => (
              <details key={x.q} className="group border-b border-ccr-ink/15 first:border-t">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-bold [&::-webkit-details-marker]:hidden">
                  {x.q}
                  <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ccr-cream text-xl leading-none transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="max-w-xl pb-6 leading-relaxed text-ccr-ink/80">{x.r}</p>
              </details>
            ))}
            <p className="pt-6 text-ccr-ink/75">
              C&rsquo;est vous qui avez besoin d&rsquo;aide&nbsp;?{" "}
              <Link href="/demande-de-soutien" className="font-bold text-ccr-ink underline underline-offset-4 hover:text-ccr-magenta">Demander un soutien</Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
