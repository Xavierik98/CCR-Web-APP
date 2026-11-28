import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "../_components/icon";
import { Reveal } from "../_components/reveal";
import { RevealText } from "../_components/reveal-text";
import { RIB, RIB_DISPONIBLE } from "../_data/dons";
import { getCampagnes, periode } from "../_data/engagements";
import { PROGRAMME } from "../_data/programme";
import { buildWhatsAppLink } from "../_data/whatsapp";

export const metadata: Metadata = {
  title: "Faire un don",
  description: "Soutenir l'œuvre de CCR Famille Casablanca : offrandes aux cultes, virement, engagement mensuel ou ponctuel, dons en nature.",
};

const CULTES = PROGRAMME.filter((p) => ["Dimanche", "Mardi", "Vendredi"].includes(p.jour)).sort((a, b) =>
  a.jour === "Dimanche" ? -1 : b.jour === "Dimanche" ? 1 : 0,
);
const RIB_WHATSAPP = buildWhatsAppLink("Bonjour, je souhaite recevoir les coordonnées bancaires (RIB) de CCR Famille pour faire un don.");

// Toutes les façons de donner, réunies sur une page : aux cultes, par
// virement, par un engagement (à tout moment) et en nature pour le social.
export default async function FaireUnDonPage() {
  const campagnes = await getCampagnes();
  return (
    <main>
      <section className="relative overflow-hidden bg-ccr-ink pb-32 pt-20 text-ccr-cream md:pt-28">
        <Image src="/images/galerie/photo-5.jpg" alt="" fill priority sizes="100vw" className="animate-slow-zoom object-cover object-center" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-ccr-ink via-ccr-ink/85 to-ccr-gold/30" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ccr-ink/70 via-transparent to-ccr-ink/30" />
        <div className="relative mx-auto max-w-6xl px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-ccr-gold-light">Soutenir l&rsquo;œuvre</p>
          <RevealText as="h1" text="Faire un don" className="mt-2 font-display text-5xl font-black md:text-6xl" />
          <Reveal delay={250}>
            <p className="mt-4 max-w-xl text-ccr-cream/80">
              Dîmes, offrandes, engagements et dons en nature font vivre l&rsquo;église et son action auprès des familles. Choisissez la façon qui vous convient.
            </p>
          </Reveal>
        </div>
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-20 overflow-hidden">
          <svg viewBox="0 0 2880 80" preserveAspectRatio="none" className="animate-wave-slide-slow absolute bottom-0 left-0 h-full w-[200%] text-ccr-cream/40">
            <path d="M0,45 C360,10 720,80 1440,45 C1800,10 2160,80 2880,45 L2880,80 L0,80 Z" fill="currentColor" />
          </svg>
          <svg viewBox="0 0 2880 80" preserveAspectRatio="none" className="animate-wave-slide absolute bottom-0 left-0 h-full w-[200%] text-ccr-cream">
            <path d="M0,50 C360,80 1080,20 1440,50 C1800,80 2520,20 2880,50 L2880,80 L0,80 Z" fill="currentColor" />
          </svg>
        </div>
      </section>

      <section className="mx-auto -mt-10 grid max-w-6xl grid-cols-2 gap-2.5 px-3 pb-10 sm:gap-6 sm:px-6 lg:grid-cols-4">
        {[
          {
            icon: "clock" as const,
            color: "bg-ccr-gold text-ccr-ink",
            titre: "Aux cultes",
            texte: (
              <>
                Dîmes et offrandes pendant les cultes :
                {CULTES.map((c) => (
                  <span key={c.titre} className="block">
                    <b className="text-ccr-ink">{c.jour}</b> {c.horaire.replace(" - ", "-")}
                  </span>
                ))}
              </>
            ),
          },
          {
            icon: "home" as const,
            color: "bg-ccr-blue text-ccr-cream",
            titre: "Par virement",
            texte: RIB_DISPONIBLE ? (
              <>
                {RIB.titulaire}
                {RIB.banque ? <span className="block">{RIB.banque}</span> : null}
                <span className="mt-1 block break-all font-mono text-ccr-ink">{RIB.numero}</span>
              </>
            ) : (
              <>
                Les coordonnées bancaires vous sont envoyées sur demande.
                <a href={RIB_WHATSAPP ?? "/contact"} target={RIB_WHATSAPP ? "_blank" : undefined} rel="noreferrer" className="mt-1 block font-semibold text-ccr-magenta hover:underline">
                  Demander le RIB &rarr;
                </a>
              </>
            ),
          },
          {
            icon: "heart" as const,
            color: "bg-ccr-magenta text-ccr-cream",
            titre: "S'engager",
            texte: (
              <>
                Un montant chaque mois ou une seule fois, à tout moment.
                <Link href="/engagement" className="mt-1 block font-semibold text-ccr-magenta hover:underline">Prendre un engagement &rarr;</Link>
              </>
            ),
          },
          {
            icon: "users" as const,
            color: "bg-ccr-ink text-ccr-cream",
            titre: "En nature",
            texte: (
              <>
                Denrées et produits de première nécessité pour l&rsquo;accompagnement social.
                <Link href="/actualites" className="mt-1 block font-semibold text-ccr-magenta hover:underline">Voir l&rsquo;appel aux dons &rarr;</Link>
              </>
            ),
          },
        ].map((b, i) => (
          <Reveal key={b.titre} delay={i * 80}>
            <div className="animate-swell h-full rounded-2xl bg-white p-3 shadow-[0_20px_50px_-25px_rgba(32,28,22,0.35)] sm:rounded-3xl sm:p-6">
              <span className={`flex h-8 w-8 items-center justify-center rounded-full sm:h-11 sm:w-11 ${b.color}`}>
                <Icon name={b.icon} className="h-4 w-4 sm:h-5 sm:w-5" />
              </span>
              <h2 className="mt-2 font-display text-base font-bold sm:mt-3 sm:text-xl">{b.titre}</h2>
              <div className="mt-1 text-[11px] leading-snug text-ccr-ink/70 sm:text-sm">{b.texte}</div>
            </div>
          </Reveal>
        ))}
      </section>

      {campagnes.length ? (
        <section className="mx-auto max-w-6xl px-3 pb-20 sm:px-6">
          <h2 className="font-display text-2xl font-bold">S&rsquo;engager maintenant</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {campagnes.map((c) => (
              <Link key={c.id} href={`/engagement/${c.id}`} className="group overflow-hidden rounded-2xl bg-white ring-1 ring-ccr-ink/5 transition-transform hover:-translate-y-0.5">
                {c.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.image} alt="" className="aspect-[16/9] w-full object-cover" />
                ) : (
                  <div className="flex aspect-[16/9] items-center justify-center bg-gradient-to-br from-ccr-gold to-ccr-magenta p-3 text-center font-display text-sm font-black text-white sm:text-lg">{c.nom}</div>
                )}
                <div className="p-3 sm:p-4">
                  {c.mensuel ? <span className="rounded-full bg-ccr-gold/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider">Chaque mois</span> : null}
                  <p className="mt-1 line-clamp-2 text-sm font-bold sm:text-base">{c.nom}</p>
                  <p className="text-[11px] text-ccr-ink/60 sm:text-xs">{periode(c)}</p>
                  <p className="mt-1 text-xs font-semibold text-ccr-magenta group-hover:underline sm:text-sm">Je m&rsquo;engage &rarr;</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
