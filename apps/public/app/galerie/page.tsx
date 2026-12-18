import type { Metadata } from "next";
import { PHOTOS, shuffle } from "../_data/galerie";
import { GalleryGrid } from "./_components/gallery-grid";
import { PageHero } from "../_components/page-hero";

export const metadata: Metadata = {
  title: "Galerie",
  description:
    "Photos et vidéos des rassemblements et événements de CCR Famille Casablanca.",
};

// Section 1.F du cahier des charges. D'autres photos et vidéos seront
// ajoutées depuis l'intranet une fois le stockage Supabase câblé (section 7).
// Rendu dynamique pour mélanger l'ordre des photos à chaque visite.
export const dynamic = "force-dynamic";

export default function GaleriePage() {
  const photos = shuffle(PHOTOS);

  return (
    <main className="bg-ccr-cream">
      <PageHero image="/images/galerie/photo-12.jpg" tint="sky" eyebrow="En images" title="Galerie" subtitle="La vie de la communauté, portée par une jeunesse qui loue, sert et grandit dans la foi. Touchez une photo pour l’agrandir." />
      <div className="relative mx-auto -mt-12 max-w-5xl px-4 pb-16 sm:px-6">
        <GalleryGrid photos={photos} />
      </div>
    </main>
  );
}
