import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "../_components/icon";
import { Reveal } from "../_components/reveal";
import { DEPARTEMENTS } from "../_data/departements";
import { buildWhatsAppLink } from "../_data/whatsapp";
import { DepartmentIcon } from "./_components/department-icon";
import { DepartementsShowcase } from "./_components/showcase";
import { COULEURS, joinLink } from "./_components/theme";

export const metadata: Metadata = {
  title: "Départements",
  description: "Les huit départements de CCR Famille Casablanca : ce que fait chaque équipe et comment la rejoindre.",
};

const ETAPES = [
  { titre: "Choisissez", texte: "Repérez l'équipe qui vous ressemble. Vous hésitez ? Écrivez-nous, nous vous aidons.", fond: "bg-ccr-gold text-ccr-ink" },
  { titre: "Écrivez-nous", texte: "Un appui sur « Rejoindre » ouvre WhatsApp avec le message déjà prêt.", fond: "bg-ccr-magenta text-white" },
  { titre: "Venez servir", texte: "Un responsable vous recontacte et vous présente l'équipe.", fond: "bg-ccr-blue text-white" },
];

const AIDE = buildWhatsAppLink("Bonjour, je souhaite servir dans la communauté mais je ne sais pas encore dans quel département. Pouvez-vous m'orienter ?");

export default function DepartementsPage() {
  return (
    <main className="overflow-x-clip">
      <DepartementsShowcase departements={DEPARTEMENTS} />

      {/* Toutes les équipes d'un coup d'œil, chacune dans sa couleur du logo. */}
      <section id="toutes" className="mx-auto max-w-6xl scroll-mt-28 px-4 pb-14 pt-6 sm:px-6 md:pb-20">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-ccr-magenta">D&rsquo;un coup d&rsquo;œil</p>
          <h2 className="mt-2 font-display text-3xl font-black md:text-4xl">Les {DEPARTEMENTS.length} départements</h2>
        </div>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DEPARTEMENTS.map((d, i) => {
            const c = COULEURS[d.couleur];
            return (
              <li key={d.nom}>
                <Reveal delay={(i % 4) * 90} className="h-full">
                  <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-ccr-ink/10 bg-white shadow-[0_18px_40px_-28px_rgba(32,28,22,0.5)] transition-transform duration-300 hover:-translate-y-1">
                    <div className="relative h-32 overflow-hidden">
                      <Image src={d.photo} alt="" fill sizes="(min-width: 1024px) 270px, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
                    </div>
                    <span aria-hidden="true" className={`block h-1.5 shrink-0 ${c.bar}`} />
                    <div className={`flex flex-1 flex-col bg-gradient-to-b ${c.fond} to-transparent to-60% p-5 pt-0`}>
                      <span className={`relative -mt-7 flex h-14 w-14 items-center justify-center rounded-2xl shadow-lg ring-4 ring-white ${c.pastille}`}>
                        <DepartmentIcon name={d.icone} className={`h-8 w-8 ${c.icon}`} />
                      </span>
                      <h3 className="mt-3 font-display text-xl font-bold leading-tight">{d.nom}</h3>
                      <p className="mb-5 mt-2 text-sm leading-relaxed text-ccr-ink/75">{d.description}</p>
                      <a
                        href={joinLink(d.nom)}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Rejoindre le département ${d.nom}`}
                        className={`mt-auto inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-bold transition-[filter] hover:brightness-110 ${c.bouton}`}
                      >
                        Rejoindre
                      </a>
                    </div>
                  </article>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Comment ça se passe. */}
      <section className="border-y border-ccr-ink/10 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
          <h2 className="text-center font-display text-3xl font-black md:text-4xl">Rejoindre une équipe</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3 md:gap-8">
            {ETAPES.map((e, i) => (
              <li key={e.titre} className="flex gap-4 md:flex-col md:items-center md:text-center">
                <span aria-hidden="true" className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full font-display text-xl font-black [font-variant-numeric:lining-nums] ${e.fond}`}>{i + 1}</span>
                <span>
                  <span className="block font-display text-xl font-bold">{e.titre}</span>
                  <span className="mt-1 block max-w-xs text-sm text-ccr-ink/75">{e.texte}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="mt-8 text-center">
            <a href={AIDE} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-ccr-sky to-ccr-blue px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-ccr-blue/25 transition-transform hover:-translate-y-0.5">
              <Icon name="whatsapp" className="h-4 w-4" /> Je ne sais pas encore, orientez-moi
            </a>
          </div>
        </div>
      </section>

      {/* Une idée en dehors des départements. */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
        <div className="relative isolate flex flex-col gap-6 overflow-hidden rounded-[2rem] bg-ccr-ink p-7 text-ccr-cream sm:p-10 md:flex-row md:items-center md:justify-between">
          <span aria-hidden="true" className="absolute -right-16 -top-20 -z-10 h-64 w-64 rounded-full bg-ccr-magenta/40 blur-3xl" />
          <span aria-hidden="true" className="absolute -bottom-24 left-1/4 -z-10 h-64 w-64 rounded-full bg-ccr-gold/30 blur-3xl" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-ccr-gold-light">Votre idée compte</p>
            <h2 className="mt-2 font-display text-2xl font-black sm:text-3xl">La communauté a un besoin ?</h2>
            <p className="mt-2 max-w-xl text-sm text-ccr-cream/80 sm:text-base">
              Vous voyez un besoin et une solution à apporter, en dehors des départements ? Proposez-la, un responsable vous recontactera.
            </p>
          </div>
          <Link href="/mon-eglise-a-un-besoin" className="shrink-0 rounded-full bg-ccr-gold px-6 py-3 text-center text-sm font-semibold text-ccr-ink transition-colors hover:bg-ccr-gold-light">
            Faire une proposition
          </Link>
        </div>
      </section>
    </main>
  );
}
