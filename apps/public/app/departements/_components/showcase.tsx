"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Departement } from "../../_data/departements";
import { COULEURS, joinLink } from "./theme";
import { DepartmentIcon } from "./department-icon";

// Vitrine des départements : une grande barre où l'on décrit ce que l'on
// aime faire (le texte d'exemple s'écrit tout seul), des suggestions, et un
// carrousel de cartes inclinées en perspective qui défile en continu. La
// recherche amène le carrousel sur le département qui correspond.

const EXEMPLES = [
  "J'aime chanter et jouer de la musique",
  "Je sais filmer, monter et faire des photos",
  "J'ai à cœur de prier pour les autres",
  "J'aime m'occuper des enfants",
  "Je veux accueillir les gens au rassemblement",
  "J'aimerais aider les familles dans le besoin",
];

const SUGGESTIONS = [
  { label: "Je chante ou je joue d'un instrument", texte: "Je chante et je joue d'un instrument" },
  { label: "J'aime les enfants", texte: "J'aime enseigner la Bible aux enfants" },
  { label: "L'image et le son, c'est mon truc", texte: "Je sais faire de la vidéo et gérer le son" },
  { label: "Je veux accueillir", texte: "Je veux accueillir les gens et organiser le rassemblement" },
];

const sansAccents = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

// Département le plus proche de ce que la personne a écrit.
function meilleur(departements: Departement[], texte: string) {
  const t = sansAccents(texte);
  let best = -1;
  let score = 0;
  departements.forEach((d, i) => {
    let s = sansAccents(d.nom)
      .split(/[^a-z]+/)
      .filter((w) => w.length > 3 && t.includes(w)).length * 2;
    for (const m of d.motsCles) if (t.includes(m)) s += 1;
    if (s > score) {
      score = s;
      best = i;
    }
  });
  return best;
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const q = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(q.matches);
    const on = () => setReduced(q.matches);
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  return reduced;
}

// Texte d'exemple tapé lettre par lettre dans la barre vide.
function useExempleTape(actif: boolean, reduced: boolean) {
  const [texte, setTexte] = useState(EXEMPLES[0]);
  useEffect(() => {
    if (!actif || reduced) {
      setTexte(EXEMPLES[0]);
      return;
    }
    let mot = 0;
    let n = 0;
    let efface = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const cible = EXEMPLES[mot];
      if (!efface) {
        n++;
        setTexte(cible.slice(0, n));
        if (n >= cible.length) {
          efface = true;
          timer = setTimeout(tick, 1800);
          return;
        }
        timer = setTimeout(tick, 55 + Math.random() * 45);
      } else {
        n -= 2;
        setTexte(cible.slice(0, Math.max(n, 0)));
        if (n <= 0) {
          efface = false;
          n = 0;
          mot = (mot + 1) % EXEMPLES.length;
          timer = setTimeout(tick, 350);
          return;
        }
        timer = setTimeout(tick, 22);
      }
    };
    setTexte("");
    timer = setTimeout(tick, 600);
    return () => clearTimeout(timer);
  }, [actif, reduced]);
  return texte;
}

export function DepartementsShowcase({ departements }: { departements: Departement[] }) {
  const n = departements.length;
  const reduced = usePrefersReducedMotion();
  const [query, setQuery] = useState("");
  const [focus, setFocus] = useState(false);
  const [active, setActive] = useState(0);
  const [pause, setPause] = useState(false);
  const [resultat, setResultat] = useState<{ index: number } | { aucun: true } | null>(null);
  const holdUntil = useRef(0);
  const typing = useRef<ReturnType<typeof setInterval> | null>(null);
  const carrouselRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number } | null>(null);
  const swiped = useRef(0);
  const exemple = useExempleTape(!focus && query === "", reduced);

  const aller = useCallback((i: number) => setActive(((i % n) + n) % n), [n]);

  // Défilement automatique, suspendu au survol, pendant une saisie et
  // quelques secondes après un choix de la personne.
  useEffect(() => {
    if (reduced || pause) return;
    const id = setInterval(() => {
      if (Date.now() < holdUntil.current) return;
      setActive((a) => (a + 1) % n);
    }, 3800);
    return () => clearInterval(id);
  }, [n, pause, reduced]);

  const trouver = useCallback(
    (texte: string) => {
      const i = meilleur(departements, texte);
      holdUntil.current = Date.now() + 15000;
      if (i < 0) {
        setResultat({ aucun: true });
        return;
      }
      setResultat({ index: i });
      aller(i);
      carrouselRef.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
    },
    [aller, departements, reduced],
  );

  // Une suggestion s'écrit dans la barre, puis la recherche se lance.
  const suggerer = (texte: string) => {
    if (typing.current) clearInterval(typing.current);
    if (reduced) {
      setQuery(texte);
      trouver(texte);
      return;
    }
    let k = 0;
    setQuery("");
    typing.current = setInterval(() => {
      k++;
      setQuery(texte.slice(0, k));
      if (k >= texte.length) {
        clearInterval(typing.current!);
        typing.current = null;
        setTimeout(() => trouver(texte), 250);
      }
    }, 28);
  };
  useEffect(() => () => void (typing.current && clearInterval(typing.current)), []);

  const choisi = resultat && "index" in resultat ? departements[resultat.index] : null;

  return (
    <section className="relative isolate overflow-hidden bg-[linear-gradient(180deg,#FAF9F6_0%,#FAF9F6_36%,#4FB9ED_74%,#4174B6_100%)] pb-14 pt-10 md:pb-16 md:pt-12">
      {/* Halos aux couleurs du logo, qui respirent lentement. */}
      <span aria-hidden="true" className="dept-halo absolute -left-32 top-24 -z-10 h-[28rem] w-[28rem] rounded-full bg-ccr-magenta/25 blur-[110px]" />
      <span aria-hidden="true" className="dept-halo absolute -right-24 top-64 -z-10 h-[26rem] w-[26rem] rounded-full bg-ccr-gold-light/30 blur-[110px] [animation-delay:-6s]" />
      <span aria-hidden="true" className="dept-halo absolute left-1/3 top-[34rem] -z-10 h-[24rem] w-[24rem] rounded-full bg-ccr-pink/30 blur-[100px] [animation-delay:-11s]" />
      <span aria-hidden="true" className="dept-halo absolute -right-10 -top-24 -z-10 h-[20rem] w-[20rem] rounded-full bg-ccr-orange/20 blur-[100px] [animation-delay:-3s]" />
      <span aria-hidden="true" className="dept-halo absolute -left-10 -top-28 -z-10 h-[18rem] w-[18rem] rounded-full bg-ccr-sky/25 blur-[100px] [animation-delay:-9s]" />

      <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-ccr-blue">Nos départements</p>
        <h1 className="mt-3 font-display text-4xl font-black leading-[1.05] text-ccr-ink sm:text-5xl md:text-6xl">
          Trouvez <span className="bg-ccr-spectrum bg-clip-text text-transparent">votre place</span> pour servir
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-[15px] text-ccr-ink/70 md:text-lg">
          {n} équipes, une place pour chacun. Écrivez ce qui vous passionne, nous vous orientons.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (query.trim()) trouver(query);
          }}
          className="relative mx-auto mt-8 max-w-3xl"
        >
          <div className="dept-glow relative flex items-center gap-2 rounded-full border-[3px] border-ccr-ink bg-white py-2 pl-5 pr-2 sm:pl-8">
            <label htmlFor="dept-q" className="sr-only">
              Ce qui vous passionne
            </label>
            <div className="relative min-w-0 flex-1">
              <input
                id="dept-q"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setResultat(null);
                }}
                onFocus={() => setFocus(true)}
                onBlur={() => setFocus(false)}
                autoComplete="off"
                className="w-full bg-transparent py-3 text-left text-base text-ccr-ink outline-none sm:text-xl"
              />
              {query === "" ? (
                <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 flex items-center truncate text-base text-ccr-ink/55 sm:text-xl">
                  {focus ? "Par exemple : je joue de la guitare" : exemple}
                  {!focus ? <span className="dept-caret ml-0.5 inline-block h-6 w-[2px] bg-ccr-ink/60" /> : null}
                </span>
              ) : null}
            </div>
            <button
              type="submit"
              disabled={!query.trim()}
              className="shrink-0 rounded-full bg-ccr-ink px-5 py-3 text-sm font-bold text-ccr-cream transition-all enabled:hover:bg-ccr-blue disabled:bg-ccr-ink/30 sm:px-7 sm:text-base"
            >
              Trouver
            </button>
          </div>
        </form>

        <div className="mx-auto mt-5 flex max-w-5xl flex-wrap justify-center gap-2 sm:-mx-16 sm:gap-3 lg:-mx-24">
          {SUGGESTIONS.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => suggerer(s.texte)}
              className="group inline-flex items-center gap-1.5 rounded-xl border border-ccr-ink/10 bg-white/70 px-3 py-2 text-[13px] font-semibold text-ccr-ink backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-ccr-magenta/40 hover:bg-white sm:text-sm"
            >
              {s.label}
              <span className="transition-transform group-hover:translate-x-1">&rarr;</span>
            </button>
          ))}
        </div>

        <div aria-live="polite" className="mt-5 min-h-[2.75rem]">
          {choisi ? (
            <a
              href={joinLink(choisi.nom)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-ccr-ink px-5 py-2.5 text-sm font-semibold text-ccr-cream shadow-lg transition-transform hover:-translate-y-0.5"
            >
              <span className="text-ccr-gold-light">Pour vous :</span> {choisi.nom}
              <span className="text-ccr-cream/60">· Rejoindre &rarr;</span>
            </a>
          ) : resultat && "aucun" in resultat ? (
            <p className="text-sm font-semibold text-ccr-ink">
              Pas de correspondance exacte : parcourez les départements, ou{" "}
              <a href="/mon-eglise-a-un-besoin" className="underline">
                proposez votre idée
              </a>
              .
            </p>
          ) : null}
        </div>
      </div>

      {/* Carrousel en perspective : la carte du centre est droite, ses voisines
          s'inclinent et reculent. */}
      <div
        ref={carrouselRef}
        className="relative mx-auto mt-4 h-[580px] max-w-[1400px] select-none [perspective:1800px] sm:h-[500px] md:mt-8 md:h-[540px]"
        onMouseEnter={() => setPause(true)}
        onMouseLeave={() => setPause(false)}
        onFocusCapture={() => setPause(true)}
        onBlurCapture={() => setPause(false)}
        onPointerDown={(e) => {
          drag.current = { x: e.clientX };
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          drag.current = null;
          if (!d) return;
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > 40) {
            swiped.current = Date.now();
            holdUntil.current = Date.now() + 8000;
            aller(active + (dx < 0 ? 1 : -1));
          }
        }}
        aria-roledescription="carrousel"
        aria-label="Départements de la communauté"
      >
        {departements.map((d, i) => {
          let o = i - active;
          if (o > n / 2) o -= n;
          if (o < -n / 2) o += n;
          const abs = Math.abs(o);
          const visible = abs <= 2;
          const transform = `translateX(calc(-50% + ${o * 62}%)) translateY(${abs * 26 + (o < 0 ? -abs * 34 : abs * 10)}px) rotateZ(${o * 5}deg) rotateY(${o * -12}deg) scale(${1 - abs * 0.12})`;
          return (
            <div
              key={d.nom}
              aria-hidden={o !== 0}
              className="absolute left-1/2 top-0 w-[88vw] max-w-[880px] transition-[transform,opacity,filter] duration-[1100ms] ease-[cubic-bezier(.2,.75,.15,1)] will-change-transform"
              style={{
                transform,
                zIndex: 20 - abs,
                opacity: visible ? (abs === 2 ? 0.55 : 1) : 0,
                filter: abs ? `saturate(${1 - abs * 0.15})` : undefined,
                pointerEvents: visible ? "auto" : "none",
              }}
              onClick={() => {
                if (o !== 0 && Date.now() - swiped.current > 300) {
                  holdUntil.current = Date.now() + 8000;
                  aller(i);
                }
              }}
            >
              <CarteSite d={d} actif={o === 0} numero={i + 1} total={n} />
            </div>
          );
        })}

        <div className="absolute inset-x-0 bottom-0 z-30 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              holdUntil.current = Date.now() + 8000;
              aller(active - 1);
            }}
            aria-label="Département précédent"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-ccr-ink shadow-lg backdrop-blur transition hover:bg-white"
          >
            &larr;
          </button>
          <div className="flex items-center gap-1.5 rounded-full bg-white/25 px-3 py-2 backdrop-blur">
            {departements.map((d, i) => (
              <button
                key={d.nom}
                type="button"
                onClick={() => {
                  holdUntil.current = Date.now() + 8000;
                  aller(i);
                }}
                aria-label={d.nom}
                aria-current={i === active}
                className={`h-2 rounded-full transition-all duration-500 ${i === active ? "w-6 bg-white" : "w-2 bg-white/50 hover:bg-white/80"}`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              holdUntil.current = Date.now() + 8000;
              aller(active + 1);
            }}
            aria-label="Département suivant"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-ccr-ink shadow-lg backdrop-blur transition hover:bg-white"
          >
            &rarr;
          </button>
        </div>
      </div>
    </section>
  );
}

// Une carte qui ressemble à la page d'accueil du département : barre de
// navigation, photo avec un grand mot posé dessus, titre et bouton.
function CarteSite({ d, actif, numero, total }: { d: Departement; actif: boolean; numero: number; total: number }) {
  const c = COULEURS[d.couleur];
  const href = joinLink(d.nom);
  const external = href.startsWith("http");
  return (
    <article className="overflow-hidden rounded-[28px] border-[6px] border-white/70 bg-ccr-cream shadow-[0_40px_80px_-30px_rgba(32,28,22,0.6)]">
      <header className="flex items-center justify-between border-b border-ccr-ink/5 px-5 py-3 sm:px-7">
        <div className="flex items-center gap-2">
          <span className={`flex h-8 w-8 items-center justify-center rounded-full ${c.pastille}`}>
            <DepartmentIcon name={d.icone} className={`h-5 w-5 ${c.icon}`} />
          </span>
          <span className="font-display text-sm font-black tracking-tight">{d.nom}</span>
        </div>
        <span aria-hidden="true" className="font-display text-xs font-black tabular-nums text-ccr-ink/35">
          {String(numero).padStart(2, "0")} / {String(total).padStart(2, "0")}
        </span>
      </header>
      <div className="grid gap-0 sm:grid-cols-[1.05fr_1fr]">
        <div className="relative h-52 overflow-hidden sm:h-[400px]">
          <Image src={d.photo} alt="" fill sizes="(max-width: 640px) 88vw, 460px" className={`object-cover transition-transform duration-[6000ms] ease-out ${actif ? "scale-110" : "scale-100"}`} />
          <span className="absolute inset-0 bg-gradient-to-t from-ccr-ink/55 via-ccr-ink/5 to-transparent" />
          {/* Grand mot qui déborde de la photo sur le texte. */}
          <span
            aria-hidden="true"
            className={`absolute -bottom-2 left-4 whitespace-nowrap font-display font-black leading-none tracking-tighter text-ccr-cream drop-shadow-[0_6px_24px_rgba(0,0,0,0.35)] sm:-bottom-4 ${d.accroche.length > 8 ? "text-[3.1rem] sm:text-[5.4rem]" : "text-[4.25rem] sm:text-[7.5rem]"}`}
          >
            {d.accroche}
          </span>
        </div>
        <div className="flex flex-col justify-between p-5 text-left sm:p-8">
          <div>
            <span aria-hidden="true" className={`block h-1 w-12 rounded-full ${c.bar}`} />
            <h2 className="mt-4 font-display text-2xl font-black italic leading-tight sm:text-[2.1rem]">{d.titre}</h2>
            <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ccr-ink/70 sm:line-clamp-none sm:text-[15px]">{d.description}</p>
          </div>
          <div className="mt-5 space-y-3">
            <a
              href={href}
              target={external ? "_blank" : undefined}
              rel={external ? "noopener noreferrer" : undefined}
              tabIndex={actif ? 0 : -1}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-ccr-ink px-5 py-3 text-sm font-bold text-ccr-cream transition-colors hover:bg-ccr-blue"
            >
              Rejoindre ce département <span aria-hidden="true">&rarr;</span>
            </a>
          </div>
        </div>
      </div>
      <span aria-hidden="true" className={`block h-1.5 ${c.bar}`} />
    </article>
  );
}
