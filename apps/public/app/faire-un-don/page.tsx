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

      <section className="relative mx-auto -mt-10 grid max-w-6xl grid-cols-2 gap-3 px-3 pb-12 sm:gap-5 sm:px-6 lg:grid-cols-4">
        {[
          {
            icon: "clock" as const,
            color: "bg-ccr-gold text-ccr-ink",
            titre: "Aux cultes",
            texte: (
              <>
                Dîmes et offrandes pendant les cultes.
                {CULTES.map((c) => (
                  <span key={c.titre} className="mt-1 block">
                    <b className="font-semibold text-ccr-ink">{c.jour}</b> {c.horaire.replace(" - ", "-")}
                  </span>
                ))}
              </>
            ),
            action: null,
          },
          {
            icon: "bank" as const,
            color: "bg-ccr-blue text-ccr-cream",
            titre: "Par virement",
            texte: RIB_DISPONIBLE ? (
              <>
                {RIB.titulaire}
                {RIB.banque ? <span className="block">{RIB.banque}</span> : null}
                <span className="mt-1 block break-all font-mono text-ccr-ink">{RIB.numero}</span>
              </>
            ) : (
              "Le RIB de l'église vous est envoyé sur demande."
            ),
            action: RIB_DISPONIBLE ? null : { href: RIB_WHATSAPP ?? "/contact", label: "Demander le RIB", external: !!RIB_WHATSAPP },
          },
          {
            icon: "heart" as const,
            color: "bg-ccr-magenta text-ccr-cream",
            titre: "S'engager",
            texte: "Un montant chaque mois ou une seule fois, à tout moment.",
            action: { href: campagnes.length ? "#campagnes" : "/engagement", label: "Choisir une campagne", external: false },
          },
          {
            icon: "gift" as const,
            color: "bg-ccr-ink text-ccr-cream",
            titre: "En nature",
            texte: "Denrées et produits de première nécessité pour l'accompagnement social.",
            action: { href: "/actualites", label: "Voir l'appel aux dons", external: false },
          },
        ].map((b, i) => (
          <Reveal key={b.titre} delay={i * 80} className="h-full">
            <div className="flex h-full flex-col rounded-3xl border border-ccr-ink/[0.06] bg-white p-4 shadow-[0_20px_50px_-28px_rgba(32,28,22,0.4)] sm:p-6">
              <span className={`flex h-10 w-10 items-center justify-center rounded-2xl sm:h-11 sm:w-11 ${b.color}`}>
                <Icon name={b.icon} className="h-5 w-5" />
              </span>
              <h2 className="mt-3 font-display text-lg font-bold sm:text-xl">{b.titre}</h2>
              <div className="mt-1 text-xs leading-relaxed text-ccr-ink/65 sm:text-sm">{b.texte}</div>
              {b.action ? (
                <a
                  href={b.action.href}
                  target={b.action.external ? "_blank" : undefined}
                  rel={b.action.external ? "noopener noreferrer" : undefined}
                  className="mt-auto pt-4 text-xs font-semibold text-ccr-magenta hover:underline sm:text-sm"
                >
                  {b.action.label} &rarr;
                </a>
              ) : null}
            </div>
          </Reveal>
        ))}
      </section>

      {campagnes.length ? (
        <section id="campagnes" className="mx-auto max-w-3xl scroll-mt-28 px-4 pb-20 sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-ccr-magenta">S&rsquo;engager</p>
          <h2 className="mt-1 font-display text-2xl font-black sm:text-3xl">Campagnes ouvertes</h2>
          <ul className="mt-5 overflow-hidden rounded-3xl border border-ccr-ink/[0.06] bg-white shadow-[0_20px_50px_-30px_rgba(32,28,22,0.4)]">
            {campagnes.map((c, i) => (
              <li key={c.id} className={i ? "border-t border-ccr-ink/[0.06]" : ""}>
                <Link href={`/engagement/${c.id}`} className="group flex items-center gap-4 px-4 py-4 transition-colors hover:bg-ccr-cream sm:px-5">
                  {c.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.image} alt="" className="h-12 w-12 shrink-0 rounded-2xl object-cover" />
                  ) : (
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-ccr-gold to-ccr-magenta text-white">
                      <Icon name="heart" className="h-5 w-5" />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{c.nom}</span>
                    <span className="block text-xs text-ccr-ink/55">{c.mensuel ? "Chaque mois" : periode(c)}</span>
                  </span>
                  <span className="hidden text-sm font-semibold text-ccr-magenta sm:inline group-hover:underline">Je m&rsquo;engage</span>
                  <span aria-hidden="true" className="text-xl text-ccr-ink/30 transition-transform group-hover:translate-x-0.5">&rsaquo;</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
