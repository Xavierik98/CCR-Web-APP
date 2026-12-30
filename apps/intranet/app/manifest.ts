import type { MetadataRoute } from "next";

// Application installable (PWA) : écran d'accueil du téléphone, plein écran,
// icône adaptative, raccourcis. Indispensable sur iPhone pour recevoir les
// notifications push.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "CCR Famille, espace gestion",
    short_name: "CCR Famille",
    description: "Espace de gestion de la communauté CCR Famille Casablanca",
    lang: "fr",
    dir: "ltr",
    start_url: "/tableau-de-bord",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait",
    background_color: "#FAF9F6",
    theme_color: "#201C16",
    categories: ["productivity", "social"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Présences", short_name: "Présences", url: "/presences", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Membres", short_name: "Membres", url: "/membres", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Mes tâches", short_name: "Tâches", url: "/mes-taches", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
