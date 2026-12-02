import type { MetadataRoute } from "next";

// Permet d'ajouter l'intranet à l'écran d'accueil (indispensable sur iPhone
// pour recevoir les notifications push).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CCR Casablanca, espace gestion",
    short_name: "CCR Intranet",
    start_url: "/tableau-de-bord",
    display: "standalone",
    background_color: "#f8f6f1",
    theme_color: "#1d1a16",
    icons: [{ src: "/icon.png", sizes: "512x512", type: "image/png", purpose: "any" }],
  };
}
