import type { Metadata } from "next";
import Link from "next/link";
import { DEPARTEMENTS } from "../_data/departements";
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
        <div className="rounded-2xl bg-ccr-ink px-8 py-10 text-center text-ccr-cream">
          <h2 className="font-display text-2xl font-bold">
            L&rsquo;église a un besoin
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ccr-cream/70">
            Vous voyez un besoin et une solution à apporter, en dehors des
            départements ? Proposez-la, un responsable vous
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
