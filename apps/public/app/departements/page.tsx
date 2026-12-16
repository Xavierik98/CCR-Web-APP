import type { Metadata } from "next";
import Link from "next/link";
import { DEPARTEMENTS } from "../_data/departements";
import { DepartementsBrowser } from "./_components/browser";
import { DepartementsShowcase } from "./_components/showcase";

export const metadata: Metadata = {
  title: "Départements",
  description:
    "Les ministères et pôles de compétences de CCR Famille Casablanca.",
};

export default function DepartementsPage() {
  return (
    <main>
      <DepartementsShowcase departements={DEPARTEMENTS} />

      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16">
        <h2 className="font-display text-3xl font-black md:text-4xl">Tous nos départements</h2>
        <span aria-hidden="true" className="mt-3 block h-1 w-14 rounded-full bg-ccr-spectrum" />
        <p className="mt-3 max-w-2xl text-ccr-ink/70">
          Des ministères et des pôles de compétences où chacun peut servir,
          apprendre et mettre son savoir-faire au service des autres.
        </p>
        <div className="mt-8">
          <DepartementsBrowser departements={DEPARTEMENTS} />
        </div>

        <div className="mt-16 rounded-2xl bg-ccr-ink px-8 py-10 text-center text-ccr-cream">
          <h2 className="font-display text-2xl font-bold">
            L&rsquo;église a un besoin
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ccr-cream/70">
            Vous voyez un besoin et une solution à apporter, en dehors des
            départements ci-dessus ? Proposez-la, un responsable vous
            recontactera.
          </p>
          <Link
            href="/mon-eglise-a-un-besoin"
            className="mt-6 inline-block rounded-full bg-ccr-gold px-6 py-3 text-sm font-semibold text-ccr-ink transition-colors hover:bg-ccr-gold-light"
          >
            Faire une proposition
          </Link>
        </div>
      </div>
    </main>
  );
}
