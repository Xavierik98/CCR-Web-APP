import Link from "next/link";
import { PageHero } from "./_components/page-hero";

// Page introuvable : même habillage que le reste du site, et des pistes.
export default function NotFound() {
  return (
    <main className="bg-ccr-cream">
      <PageHero image="/images/galerie/photo-24.jpg" tint="sky" eyebrow="Page introuvable" title="Cette page n’existe pas" subtitle="Le lien est peut-être ancien ou mal recopié. Voici où aller." />
      <div className="relative z-10 mx-auto -mt-16 grid max-w-3xl gap-3 px-4 pb-16 sm:grid-cols-3 sm:px-6">
        {[
          ["/", "Accueil", "Découvrir la communauté"],
          ["/cultes-et-programmes", "Rassemblements", "Les rendez-vous de la semaine"],
          ["/contact", "Contact", "Nous écrire ou venir"],
        ].map(([href, t, d]) => (
          <Link key={href} href={href} className="rounded-3xl bg-white p-5 shadow-[0_20px_50px_-30px_rgba(32,28,22,0.45)] transition-transform hover:-translate-y-0.5">
            <span className="block font-display text-lg font-bold">{t}</span>
            <span className="block text-sm text-ccr-ink/60">{d}</span>
          </Link>
        ))}
      </div>
    </main>
  );
}
