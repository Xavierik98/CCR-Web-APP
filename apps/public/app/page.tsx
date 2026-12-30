import Image from "next/image";
import Link from "next/link";
import { HeroSlideshow } from "./_components/hero-slideshow";
import { Icon } from "./_components/icon";
import { Marquee } from "./_components/marquee";
import { ActualiteMedia } from "./_components/actualite-media";
import { NextActivity } from "./_components/next-activity";
import { Reveal } from "./_components/reveal";
import { RevealText } from "./_components/reveal-text";
import { TypeOnce } from "./_components/type-once";
import { TypewriterWords } from "./_components/typewriter-words";
import { VisionIcon } from "./_components/vision-icons";
import { YoutubeBackground } from "./_components/youtube-background";
import { formatDateActualite, getActualites } from "./_data/actualites";
import { getCampagnes } from "./_data/engagements";
import { ADRESSE } from "./_data/contact";
import { RIB, RIB_DISPONIBLE } from "./_data/dons";
import { PHOTOS } from "./_data/galerie";
import { PILIERS } from "./_data/piliers";
import { buildWhatsAppLink } from "./_data/whatsapp";

// Structure de la page d'accueil (section 1.A du cahier des charges). Les sections
// sans donnée officielle (actualités, témoignages) restent honnêtes : aucun
// contenu générique ou inventé n'est publié à leur place.

// Couleur du trait de chaque icône de la vision, reprise du logo.
const VISION_COLORS = {
  gold: "text-ccr-gold-light",
  magenta: "text-ccr-magenta",
  blue: "text-ccr-sky",
};

const WHATSAPP_URL = buildWhatsAppLink(
  "Bonjour CCR Famille, j'aimerais avoir des informations.",
);

const RIB_WHATSAPP_URL = buildWhatsAppLink(
  "Bonjour, je souhaite participer à la collecte par virement. Pouvez-vous m'envoyer le RIB de la communauté ?",
);

export default async function HomePage() {
  const [ACTUALITES, CAMPAGNES] = await Promise.all([getActualites(), getCampagnes()]);
  return (
    <main>
      <section className="relative isolate flex min-h-[520px] items-center overflow-hidden md:min-h-[640px]">
        <div className="absolute inset-0 -z-10">
          <HeroSlideshow
            images={[
              { src: "/images/hero-1.jpg", position: "center 65%" },
              { src: "/images/hero-2.jpg", position: "center 35%" },
            ]}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ccr-ink via-ccr-ink/75 to-ccr-ink/40" />
        </div>

        <div className="mx-auto max-w-6xl px-6 py-16">
          <h1 className="animate-fade-in-up font-display text-5xl font-black leading-[1.05] tracking-tight text-ccr-cream md:text-6xl">
            La famille
            <br />
            <TypeOnce
              loop
              segments={[
                { text: "CCR", className: "text-ccr-magenta" },
                { text: " à Casablanca", className: "text-ccr-gold-light" },
              ]}
            />
          </h1>
          <p
            className="animate-fade-in-up mt-6 max-w-md text-lg text-ccr-cream/80"
            style={{ animationDelay: "150ms" }}
          >
            Une communauté qui accueille, qui forme et qui envoie, en plein cœur
            de Casablanca.
          </p>
          <div
            className="animate-fade-in-up mt-8 grid gap-3 sm:flex sm:flex-wrap sm:gap-4"
            style={{ animationDelay: "300ms" }}
          >
            <Link
              href="/a-propos"
              className="order-2 rounded-2xl border border-ccr-cream/40 bg-ccr-cream/10 px-6 py-3.5 text-center text-[15px] font-semibold text-ccr-cream backdrop-blur-md transition-colors hover:bg-ccr-cream/15 active:scale-[0.98] sm:order-none sm:rounded-full sm:py-3 sm:text-sm"
            >
              Découvrir la communauté
            </Link>
            <Link
              href="/cultes-et-programmes"
              className="order-1 rounded-2xl bg-ccr-gold px-6 py-3.5 text-center text-[15px] font-semibold text-ccr-ink shadow-[0_10px_24px_-12px_rgba(227,166,56,0.9)] transition-transform hover:scale-105 hover:bg-ccr-gold-light active:scale-[0.98] sm:order-none sm:rounded-full sm:py-3 sm:text-sm"
            >
              Participer à un rassemblement
            </Link>
            <a
              href={WHATSAPP_URL ?? "/contact"}
              target={WHATSAPP_URL ? "_blank" : undefined}
              rel={WHATSAPP_URL ? "noopener noreferrer" : undefined}
              className="order-3 inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-ccr-sky to-ccr-blue px-6 py-3.5 text-[15px] font-semibold text-white shadow-lg shadow-ccr-blue/25 transition-transform hover:scale-105 active:scale-[0.98] sm:order-none sm:rounded-full sm:py-3 sm:text-sm"
            >
              <Icon name="chat" className="h-4 w-4" />
              Nous écrire sur WhatsApp
            </a>
          </div>
        </div>
      </section>

      {/* Notre vision, juste après le hero : bande sombre, grandes icônes au
          trait qui se dessinent, titres en capitales (inspiration
          impactcentrechretien.com, aux couleurs CCR). */}
      <section className="relative bg-ccr-ink pb-20 pt-14 text-center text-ccr-cream md:pb-24 md:pt-16">
        <div className="mx-auto max-w-6xl px-6">
          <RevealText
            as="p"
            text="Notre vision"
            className="text-xs font-semibold uppercase tracking-[0.3em] text-ccr-gold-light"
          />
          <RevealText
            as="h2"
            text="Le chemin de chaque personne qui franchit nos portes"
            className="mx-auto mt-3 max-w-2xl font-display text-3xl font-black md:text-4xl"
          />

          {/* Trois colonnes côte à côte, aussi sur mobile (en plus petit). */}
          <div className="-mx-2 mt-8 grid grid-cols-3 gap-2 md:mx-0 md:mt-14 md:gap-10">
            {PILIERS.map((pilier, index) => (
              <Reveal key={pilier.nom} delay={index * 200}>
                <article className="group flex h-full flex-col items-center rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.07] to-white/[0.02] px-2 pb-3 pt-4 md:rounded-none md:border-0 md:bg-none md:p-0">
                  <VisionIcon
                    name={pilier.nom as "Rassembler" | "Former" | "Envoyer"}
                    className={`h-10 w-10 transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-105 md:h-24 md:w-24 ${VISION_COLORS[pilier.accent]}`}
                  />
                  <h3 className="mt-2.5 text-[10px] font-bold uppercase tracking-[0.1em] md:mt-6 md:text-xl md:tracking-[0.15em]">
                    {pilier.nom}
                  </h3>
                  <p className="mt-1.5 text-[10px] leading-snug text-ccr-cream/70 md:hidden">{pilier.court}</p>
                  <p className="mt-3 hidden max-w-xs text-sm leading-relaxed text-ccr-cream/75 md:block">
                    {pilier.texte}
                  </p>
                  <p className="mt-auto pt-2 text-[8.5px] font-semibold uppercase tracking-wide text-ccr-cream/40 md:mt-3 md:pt-0 md:text-xs">
                    {pilier.verset}
                  </p>
                </article>
              </Reveal>
            ))}
          </div>

          <Link
            href="/a-propos"
            className="mt-8 inline-block rounded-full border border-ccr-cream/30 md:mt-14 px-6 py-3 text-sm font-semibold transition-colors hover:border-ccr-gold-light hover:text-ccr-gold-light"
          >
            En savoir plus sur notre vision &rarr;
          </Link>
        </div>

        {/* Vague de transition vers le contenu clair, dans l'esprit des bandes
            courbes de familletransformation.com. */}
        <svg
          viewBox="0 0 1440 60"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute bottom-0 left-0 h-10 w-full translate-y-full text-ccr-ink"
        >
          <path
            d="M0,0 C360,60 1080,-30 1440,20 L1440,0 L0,0 Z"
            fill="currentColor"
          />
        </svg>
      </section>

      <Reveal>
        <section id="prochaines-activites" className="mx-auto max-w-6xl px-5 pb-12 pt-20 sm:px-6 md:pb-16 md:pt-24">
          <RevealText as="h2" text="Prochaines activités" className="font-display text-2xl font-bold" />
          <NextActivity />
        </section>
      </Reveal>

      <Reveal>
        <section
          id="departements"
          className="relative isolate flex min-h-[320px] items-center justify-center overflow-hidden py-12 text-center md:min-h-[420px] md:py-0"
        >
          {/* Photo derrière la vidéo : la section reste belle si la vidéo ne se charge pas. */}
          <Image src="/images/galerie/photo-16.jpg" alt="" fill sizes="100vw" className="object-cover" />
          <YoutubeBackground videoId="0INBD8VtAX0" />
          <div className="absolute inset-0 bg-ccr-ink/70" />
          <div className="relative px-6">
            <p className="text-xs font-semibold uppercase tracking-wide text-ccr-gold-light">
              Un style de vie
            </p>
            <h2 className="mt-3 font-display text-4xl font-black text-ccr-cream md:text-5xl">
              <TypewriterWords words={["Intercession", "Prière", "Adoration", "Louange"]} />
            </h2>
            <p className="mx-auto mt-4 max-w-md text-ccr-cream/70">
              Ce que nous vivons dans nos rassemblements et nos réunions, porté par
              nos départements.
            </p>
            <Link
              href="/departements"
              className="mt-6 inline-block rounded-full border border-ccr-cream/40 px-6 py-3 text-sm font-semibold text-ccr-cream transition-colors hover:bg-ccr-cream/10"
            >
              Découvrir nos départements &rarr;
            </Link>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section id="galerie" className="py-12 md:py-16">
          <div className="mx-auto max-w-6xl px-6">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-ccr-magenta">Galerie</p>
            <RevealText
              as="h2"
              text="Une jeunesse qui vit sa foi"
              className="mt-2 font-display text-3xl font-black md:text-4xl"
            />
            <Reveal delay={200}>
              <p className="mt-3 max-w-2xl text-ccr-ink/70">
                Avec la JCCR, nos jeunes louent, servent, se forment et
                partagent de vrais moments de famille. Ils portent
                la communauté d&rsquo;aujourd&rsquo;hui et celle de demain.
              </p>
            </Reveal>
          </div>

          <div className="mt-6">
            <Marquee shuffle>
              {PHOTOS.map((photo) => (
                <div
                  key={photo.src}
                  className="relative h-48 w-48 shrink-0 overflow-hidden rounded-xl sm:h-56 sm:w-56"
                >
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes="224px"
                    loading="eager"
                    className="object-cover"
                  />
                </div>
              ))}
            </Marquee>
          </div>

          <div className="mx-auto max-w-6xl px-6">
            <Link href="/galerie" className="mt-6 inline-block text-sm font-semibold text-ccr-magenta hover:underline">
              Voir toutes les photos &rarr;
            </Link>
          </div>
        </section>
      </Reveal>

      <Reveal>
        <section id="actualites" className="mx-auto max-w-6xl px-5 py-12 sm:px-6 md:py-16">
          <RevealText as="h2" text="Actualités" className="font-display text-2xl font-bold" />

          {ACTUALITES.length === 0 ? (
            <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-ccr-ink/15 bg-ccr-ink/5 px-6 py-12 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-ccr-blue/10 text-ccr-blue">
                <Icon name="book" className="h-6 w-6" />
              </span>
              <p className="text-sm text-ccr-ink/60">
                Aucune actualité publiée pour l&rsquo;instant. Revenez bientôt.
              </p>
            </div>
          ) : (
            <>
              {/* Deux colonnes côte à côte sur mobile (cartes réduites), trois sur grand écran. */}
              <div className="mt-5 grid grid-cols-2 gap-3 sm:mt-6 sm:gap-6 lg:grid-cols-3">
                {ACTUALITES.slice(0, 3).map((article, i) => (
                  <article
                    key={article.slug}
                    className={`flex h-full flex-col overflow-hidden rounded-2xl border border-ccr-ink/10 bg-white shadow-[0_10px_30px_-18px_rgba(32,28,22,0.35)] transition-transform hover:-translate-y-1 hover:shadow-md ${i === 2 ? "hidden lg:flex" : ""}`}
                  >
                    <div className="relative aspect-[16/9] shrink-0">
                      <ActualiteMedia
                        article={article}
                        sizes="(min-width: 1024px) 33vw, 50vw"
                      />
                    </div>
                    <div className="flex flex-1 flex-col p-3 sm:p-5">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-ccr-magenta sm:text-xs">
                        {article.evenement ? "Événement, " : ""}
                        {formatDateActualite(article.date)}
                      </p>
                      <h3 className="mt-1 line-clamp-2 min-h-[2.5em] font-display text-sm font-bold leading-snug sm:text-lg">
                        {article.titre}
                      </h3>
                      {/* Texte limité à trois lignes : les cartes gardent la même hauteur. */}
                      <p className="mt-1 line-clamp-3 min-h-[4.5em] text-xs leading-normal text-ccr-ink/70 sm:text-sm">
                        {article.texte}
                      </p>
                      <Link href={`/actualites#${article.slug}`} className="mt-auto pt-3 text-xs font-semibold text-ccr-magenta hover:underline sm:text-sm">
                        En savoir plus &rarr;
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
              <Link
                href="/actualites"
                className="mt-6 inline-block text-sm font-semibold text-ccr-magenta hover:underline"
              >
                Toutes les actualités &rarr;
              </Link>
            </>
          )}
        </section>
      </Reveal>

      {/* Demande de soutien mise en avant : toute personne dans le besoin doit
          trouver tout de suite comment demander de l'aide. */}
      <Reveal>
        <section className="mx-auto max-w-6xl px-4 pb-8 sm:px-6 md:pb-12">
          <Link
            href="/demande-de-soutien"
            className="group relative flex items-center gap-4 overflow-hidden rounded-3xl border border-white/70 bg-white/60 p-5 shadow-[0_20px_50px_-30px_rgba(218,41,121,0.45),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-xl transition-transform hover:-translate-y-0.5 sm:gap-6 sm:p-7"
          >
            <span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-ccr-magenta/15 blur-3xl" />
            {/* Symbole de l'Association Cœur Solidaire, qui accompagne les demandes de soutien. */}
            <span className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white p-2 shadow-lg shadow-ccr-magenta/20 ring-1 ring-ccr-magenta/10 sm:h-20 sm:w-20 sm:p-2.5">
              <Image src="/images/partenaires/coeur-solidaire-symbole.png" alt="Association Cœur Solidaire" width={80} height={74} className="h-full w-full object-contain" />
            </span>
            <span className="relative min-w-0 flex-1">
              <span className="block font-display text-lg font-bold leading-tight sm:text-2xl">Vous traversez une période difficile ?</span>
              <span className="mt-1 block text-xs text-ccr-ink/70 sm:text-sm">
                L&rsquo;accompagnement social de la communauté peut vous aider (denrées alimentaires, produits de première nécessité). Faites une demande en toute discrétion.
              </span>
            </span>
            <span className="btn-aide relative hidden shrink-0 rounded-full bg-ccr-ink px-5 py-2.5 text-sm font-semibold text-ccr-cream transition-colors group-hover:bg-ccr-magenta sm:inline-block">
              Demander un soutien
            </span>
            <span aria-hidden="true" className="relative text-xl text-ccr-magenta sm:hidden">&rarr;</span>
          </Link>
        </section>
      </Reveal>

      {/* Soutenir l'œuvre : photo de louange, typographie géante et liste
          façon réglages iOS. Une seule action principale. */}
      <Reveal>
        <section id="soutenir" className="mx-auto max-w-6xl scroll-mt-32 px-4 pb-10 sm:px-6 md:pb-16">
          <div className="relative isolate overflow-hidden rounded-[2rem] bg-ccr-ink text-ccr-cream">
            <div aria-hidden="true" className="absolute inset-0 -z-20 md:left-[36%]">
              <Image
                src="/images/galerie/photo-13.jpg"
                alt=""
                fill
                sizes="(min-width: 768px) 720px, 100vw"
                className="object-cover object-[60%_25%] opacity-75 md:object-[50%_18%] md:opacity-90"
              />
            </div>
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-ccr-ink via-ccr-ink/85 to-ccr-ink/30 md:bg-gradient-to-r md:from-ccr-ink md:from-40% md:via-ccr-ink/60 md:via-60% md:to-ccr-ink/10" />
            <div aria-hidden="true" className="absolute -bottom-24 -left-16 -z-10 h-72 w-72 rounded-full bg-ccr-magenta/30 blur-3xl" />
            <p
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-[0.18em] right-[-0.04em] -z-10 select-none font-display text-[26vw] font-black leading-none text-transparent [-webkit-text-stroke:1.5px_rgba(250,249,246,0.18)] md:bottom-auto md:left-10 md:right-auto md:top-[-0.2em] md:text-[10rem] md:[-webkit-text-stroke:1.5px_rgba(250,249,246,0.35)]"
            >
              Donner
            </p>

            <div className="grid grid-cols-1 gap-8 px-6 pb-8 pt-40 sm:px-10 sm:pt-48 md:grid-cols-[1.3fr_1fr] md:items-end [&>*]:min-w-0 md:gap-12 md:px-12 md:pb-12 md:pt-36">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.35em] text-ccr-gold-light">Soutenir l&rsquo;œuvre</p>
                <h2 className="mt-3 font-display text-4xl font-black leading-[1.02] sm:text-5xl">
                  Chaque don fait <span className="italic text-ccr-gold-light">grandir</span> la famille.
                </h2>
                <blockquote className="mt-5 max-w-md border-l-2 border-ccr-gold/70 pl-4 text-sm leading-relaxed text-ccr-cream/75">
                  « Que chacun donne comme il l&rsquo;a résolu en son cœur, sans tristesse ni contrainte ; car Dieu aime celui qui donne avec joie. »
                  <cite className="mt-1 block text-xs not-italic font-semibold uppercase tracking-[0.2em] text-ccr-cream/50">2 Corinthiens 9:7</cite>
                </blockquote>
              </div>

              <div>
                <ul className="overflow-hidden rounded-3xl border border-white/15 bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_30px_60px_-30px_rgba(0,0,0,0.7)] backdrop-blur-2xl backdrop-saturate-150">
                  <li className="flex items-center gap-4 px-5 py-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ccr-gold text-ccr-ink">
                      <Icon name="home" className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">Pendant le rassemblement</span>
                      <span className="block text-xs text-ccr-cream/60">Dîmes et offrandes, chaque dimanche</span>
                    </span>
                  </li>
                  <li className="border-t border-white/10">
                    <a
                      href={RIB_DISPONIBLE ? "/faire-un-don" : RIB_WHATSAPP_URL ?? "/contact"}
                      target={!RIB_DISPONIBLE && RIB_WHATSAPP_URL ? "_blank" : undefined}
                      rel={!RIB_DISPONIBLE && RIB_WHATSAPP_URL ? "noopener noreferrer" : undefined}
                      className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-white/10"
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ccr-blue text-white">
                        <Icon name="whatsapp" className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">Par virement</span>
                        <span className="block truncate text-xs text-ccr-cream/60">
                          {RIB_DISPONIBLE ? `${RIB.titulaire}, RIB disponible` : "Recevez le RIB en un message"}
                        </span>
                      </span>
                      <span aria-hidden="true" className="text-ccr-cream/40 transition-transform group-hover:translate-x-0.5">&rsaquo;</span>
                    </a>
                  </li>
                  <li className="border-t border-white/10">
                    <Link href="/engagement" className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-white/10">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ccr-magenta text-white">
                        <Icon name="heart" className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">Engagement</span>
                        <span className="block truncate text-xs text-ccr-cream/60">
                          {CAMPAGNES.length > 1 ? `${CAMPAGNES.length} campagnes ouvertes` : "Mensuel ou ponctuel, à tout moment"}
                        </span>
                      </span>
                      <span aria-hidden="true" className="text-ccr-cream/40 transition-transform group-hover:translate-x-0.5">&rsaquo;</span>
                    </Link>
                  </li>
                </ul>
                <Link
                  href="/faire-un-don"
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-ccr-gold px-6 py-3.5 text-sm font-bold text-ccr-ink shadow-lg shadow-ccr-gold/25 transition-colors hover:bg-ccr-gold-light"
                >
                  Je donne &rarr;
                </Link>
              </div>
            </div>
          </div>
        </section>
      </Reveal>

      {/* Bloc d'appel à l'action avant le footer, juste avant de quitter la page. */}
      <Reveal>
        <section id="contact" className="mx-auto max-w-6xl px-4 pb-12 sm:px-6 md:pb-20">
          <div className="rounded-3xl bg-ccr-ink px-5 py-7 text-ccr-cream sm:px-8 sm:py-12 md:flex md:items-center md:justify-between md:gap-10 md:px-12">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-ccr-gold">
                Première visite ?
              </p>
              <RevealText
                as="h2"
                text="Vous êtes les bienvenus ce dimanche"
                className="mt-2 font-display text-2xl font-black sm:text-3xl md:text-4xl"
              />
              <p className="mt-3 max-w-lg text-sm text-ccr-cream/70">
                Retrouvez-nous au {ADRESSE}, ou écrivez-nous pour préparer
                votre venue ou proposer votre aide dans un département.
              </p>
            </div>
            <div className="mt-5 grid shrink-0 grid-cols-2 gap-2 sm:mt-6 sm:flex sm:flex-wrap sm:gap-3 md:mt-0">
              <Link
                href="/contact"
                className="rounded-2xl bg-ccr-gold px-4 py-3 text-center text-sm font-semibold text-ccr-ink transition-colors hover:bg-ccr-gold-light sm:rounded-full sm:px-6"
              >
                Nous contacter
              </Link>
              <Link
                href="/departements"
                className="rounded-2xl border border-ccr-cream/40 px-4 py-3 text-center text-sm font-semibold transition-colors hover:border-ccr-cream sm:rounded-full sm:px-6"
              >
                Servir dans la communauté
              </Link>
            </div>
          </div>
        </section>
      </Reveal>
    </main>
  );
}
