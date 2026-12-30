import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CampaignList } from "../_components/campaign-list";
import { Icon } from "../_components/icon";
import { Reveal } from "../_components/reveal";
import { ADRESSE, MAPS_DIRECTIONS_URL } from "../_data/contact";
import { RIB, RIB_DISPONIBLE } from "../_data/dons";
import { getCampagnes } from "../_data/engagements";
import { PROGRAMME } from "../_data/programme";
import { buildWhatsAppLink } from "../_data/whatsapp";
import { WaysToGive, type Way } from "./_components/ways-to-give";

export const metadata: Metadata = {
  title: "Faire un don",
  description: "Soutenir l'œuvre de CCR Famille Casablanca : offrandes aux rassemblements, virement, engagement mensuel ou ponctuel, dons en nature.",
};

const RASSEMBLEMENTS = PROGRAMME.filter((p) => ["Dimanche", "Mardi", "Vendredi"].includes(p.jour)).sort((a, b) =>
  a.jour === "Dimanche" ? -1 : b.jour === "Dimanche" ? 1 : 0,
);
const RIB_WHATSAPP = buildWhatsAppLink("Bonjour, je souhaite recevoir les coordonnées bancaires (RIB) de CCR Famille pour faire un don.");
const NATURE_WHATSAPP = buildWhatsAppLink("Bonjour, je souhaite donner des denrées ou des produits de première nécessité pour l'accompagnement social. Quand puis-je les déposer ?");

const bouton = "mt-auto inline-flex w-fit items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold transition-[filter,transform] hover:-translate-y-0.5 hover:brightness-110";

// Toutes les façons de donner, réunies sur une page : aux rassemblements, par
// virement, par un engagement (à tout moment) et en nature pour le social.
export default async function FaireUnDonPage() {
  const campagnes = await getCampagnes();

  const ways: Way[] = [
    {
      id: "place",
      icon: "home",
      mot: "Sur place",
      titre: "Dîmes et offrandes, pendant les rassemblements",
      fond: "bg-gradient-to-br from-ccr-gold-light to-ccr-gold text-ccr-ink",
      contenu: (
        <>
          <ul className="mb-6 max-w-lg divide-y divide-ccr-ink/15">
            {RASSEMBLEMENTS.map((c) => (
              <li key={c.titre} className="flex flex-wrap items-baseline justify-between gap-x-4 py-3">
                <span className="font-display text-xl font-black lg:text-2xl">{c.jour}</span>
                <span className="font-semibold [font-variant-numeric:lining-nums]">{c.horaire}</span>
              </li>
            ))}
          </ul>
          <p className="mb-5 max-w-lg text-sm">{ADRESSE}</p>
          <a href={MAPS_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className={`${bouton} bg-ccr-ink text-ccr-cream`}>
            <Icon name="route" className="h-4 w-4" /> Voir l&rsquo;itinéraire
          </a>
        </>
      ),
    },
    {
      id: "virement",
      icon: "bank",
      mot: "Virement",
      titre: RIB_DISPONIBLE ? "Un virement, depuis votre banque" : "Recevez le RIB en un message",
      fond: "bg-gradient-to-br from-ccr-blue to-[#2f5a94] text-white",
      contenu: RIB_DISPONIBLE ? (
        <dl className="max-w-lg space-y-3 rounded-3xl bg-white/15 p-5 ring-1 ring-white/25">
          <div>
            <dt className="text-xs font-semibold">Titulaire</dt>
            <dd className="font-bold">{RIB.titulaire}</dd>
          </div>
          {RIB.banque ? (
            <div>
              <dt className="text-xs font-semibold">Banque</dt>
              <dd className="font-bold">{RIB.banque}</dd>
            </div>
          ) : null}
          <div>
            <dt className="text-xs font-semibold">RIB</dt>
            <dd className="break-all font-mono text-lg">{RIB.numero}</dd>
          </div>
        </dl>
      ) : (
        <>
          <p className="mb-6 max-w-md text-base leading-relaxed">
            Le message est déjà écrit : il ne reste qu&rsquo;à l&rsquo;envoyer. Vous recevez les coordonnées bancaires de la communauté en réponse, et vous donnez quand vous le souhaitez.
          </p>
          <a href={RIB_WHATSAPP} target="_blank" rel="noopener noreferrer" className={`${bouton} bg-white text-ccr-ink`}>
            <Icon name="whatsapp" className="h-4 w-4" /> Demander le RIB
          </a>
        </>
      ),
    },
    {
      id: "engagement",
      icon: "heart",
      mot: "S'engager",
      titre: "Un montant chaque mois, ou une seule fois",
      fond: "bg-gradient-to-br from-ccr-magenta to-[#a81a5b] text-white",
      contenu: (
        <>
          <p className="mb-6 max-w-md text-base leading-relaxed">
            Vous choisissez la campagne, le montant et le rythme. La trésorerie suit votre engagement avec vous, et vous pouvez commencer à tout moment.
          </p>
          <Link href={campagnes.length ? "#campagnes" : "/engagement"} className={`${bouton} bg-white text-ccr-ink`}>
            {campagnes.length > 1 ? `Voir les ${campagnes.length} campagnes` : "Prendre un engagement"} <span aria-hidden="true">&rarr;</span>
          </Link>
        </>
      ),
    },
    {
      id: "nature",
      icon: "gift",
      mot: "En nature",
      titre: "De quoi remplir un panier pour une famille",
      fond: "bg-gradient-to-br from-ccr-ink to-[#3a3226] text-ccr-cream",
      contenu: (
        <>
          <p className="max-w-md text-base leading-relaxed text-ccr-cream/90">Denrées et produits de première nécessité, remis par l&rsquo;accompagnement social.</p>
          <ul className="mb-6 mt-4 flex max-w-lg flex-wrap gap-2">
            {["Riz", "Huile", "Sucre", "Farine", "Semoule", "Lait", "Spaghetti", "Tomate"].map((p) => (
              <li key={p} className="rounded-full bg-white/10 px-4 py-2 text-sm font-semibold ring-1 ring-white/20">{p}</li>
            ))}
          </ul>
          <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-3">
            <a href={NATURE_WHATSAPP} target="_blank" rel="noopener noreferrer" className={`${bouton} !mt-0 bg-ccr-gold text-ccr-ink`}>
              <Icon name="whatsapp" className="h-4 w-4" /> Proposer un don
            </a>
            <Link href="/actualites" className="text-sm font-semibold text-ccr-gold-light hover:underline">Voir l&rsquo;appel aux dons</Link>
          </div>
        </>
      ),
    },
  ];

  return (
    <main className="overflow-x-clip bg-ccr-cream">
      {/* Le mot géant et la photo s'entrelacent : « Donner » passe derrière la
          famille, puis devant. */}
      <section className="relative isolate overflow-hidden bg-[linear-gradient(180deg,#FDF3DC_0%,#FAF9F6_100%)] pb-10 pt-10 md:pb-16 md:pt-14">
        <span aria-hidden="true" className="dept-halo absolute -left-24 top-10 -z-20 h-[26rem] w-[26rem] rounded-full bg-ccr-gold-light/45 blur-[110px]" />
        <span aria-hidden="true" className="dept-halo absolute -right-24 top-40 -z-20 h-[26rem] w-[26rem] rounded-full bg-ccr-pink/35 blur-[110px] [animation-delay:-7s]" />
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-ccr-cream to-transparent" />
        <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
          <h1 className="sr-only">Faire un don</h1>
          <div className="relative mx-auto h-[19rem] sm:h-[26rem] md:h-[33rem]">
            <span aria-hidden="true" className="absolute inset-x-0 top-0 text-center font-display text-[25vw] font-black leading-[0.85] tracking-[-0.05em] text-ccr-ink md:text-[15.5rem]">Donner</span>
            <div className="absolute inset-x-[8%] bottom-0 top-[24%] overflow-hidden rounded-[2.5rem] shadow-[0_50px_100px_-40px_rgba(32,28,22,0.7)] md:inset-x-[17%] md:top-[27%]">
              <Image src="/images/galerie/photo-14.jpg" alt="La famille CCR réunie au parc" fill priority sizes="(min-width: 768px) 760px, 92vw" className="animate-slow-zoom object-cover object-[50%_42%]" />
              <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ccr-ink/50 via-transparent to-transparent" />
            </div>
            <span aria-hidden="true" className="absolute inset-x-0 bottom-[-0.12em] text-center font-display text-[15vw] font-black italic leading-none tracking-[-0.04em] text-ccr-gold-light drop-shadow-[0_8px_30px_rgba(32,28,22,0.45)] md:text-[8.5rem]">avec joie</span>
          </div>
          <Reveal>
            <blockquote className="mx-auto mt-8 max-w-2xl text-center text-base leading-relaxed text-ccr-ink/80 md:mt-12 md:text-lg">
              « Que chacun donne comme il l&rsquo;a résolu en son cœur, sans tristesse ni contrainte ; car Dieu aime celui qui donne avec joie. »
              <cite className="mt-2 block text-sm font-bold not-italic text-ccr-gold-deep">2 Corinthiens 9:7</cite>
            </blockquote>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 md:pb-24">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3 md:mb-8">
          <h2 className="font-display text-3xl font-black leading-tight md:text-5xl">Choisissez votre façon</h2>
          <p className="max-w-sm text-sm text-ccr-ink/75 md:text-base">Dîmes, offrandes, engagements et dons en nature font vivre la communauté et son action auprès des familles.</p>
        </div>
        <WaysToGive ways={ways} />
      </section>

      {campagnes.length ? (
        <section id="campagnes" className="scroll-mt-28 border-t border-ccr-ink/10 bg-white">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-[1fr_1.4fr] md:py-20">
            <div>
              <h2 className="font-display text-3xl font-black leading-tight md:text-5xl">Campagnes ouvertes</h2>
              <p className="mt-3 max-w-xs text-ccr-ink/75">Touchez une campagne pour choisir votre montant et votre rythme.</p>
            </div>
            <CampaignList campagnes={campagnes} />
          </div>
        </section>
      ) : null}

      {/* Celui qui donne et celui qui reçoit : le passage vers l'aide. */}
      <section className="bg-ccr-cream">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-4 px-4 py-12 sm:flex-row sm:items-center sm:justify-between sm:px-6 md:py-14">
          <div>
            <h2 className="font-display text-2xl font-black md:text-3xl">C&rsquo;est vous qui avez besoin d&rsquo;aide ?</h2>
            <p className="mt-1 text-ccr-ink/75">Dites-le nous, en toute discrétion.</p>
          </div>
          <Link href="/demande-de-soutien" className="shrink-0 rounded-full border-2 border-ccr-ink px-6 py-3 text-sm font-bold transition-colors hover:bg-ccr-ink hover:text-ccr-cream">Demander un soutien</Link>
        </div>
      </section>
    </main>
  );
}
