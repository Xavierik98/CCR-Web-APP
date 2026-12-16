// Couleurs des départements et lien pour les rejoindre (vitrine animée).
import type { Departement } from "../../_data/departements";
import { buildWhatsAppLink } from "../../_data/whatsapp";

export function joinLink(nom: string) {
  const message = `Bonjour, je souhaite rejoindre le département "${nom}". Pouvez-vous me recontacter ?`;
  return (
    buildWhatsAppLink(message) ??
    `/mon-eglise-a-un-besoin?departement=${encodeURIComponent(nom)}`
  );
}

// Teintes de chaque ministère (fond du visuel, halo animé, pictogramme).
export const COULEURS: Record<Departement["couleur"], { panel: string; blob: string; icon: string; chip: string; link: string; bar: string }> = {
  gold: { panel: "bg-gradient-to-br from-[#fff4dc] to-[#fde7b8]", blob: "bg-ccr-gold/35", icon: "text-[#9a6a0c]", chip: "bg-ccr-gold/15 text-[#9a6a0c]", link: "text-[#9a6a0c]", bar: "bg-ccr-gold" },
  blue: { panel: "bg-gradient-to-br from-[#e6effb] to-[#cfe0f6]", blob: "bg-ccr-blue/25", icon: "text-ccr-blue", chip: "bg-ccr-blue/10 text-ccr-blue", link: "text-ccr-blue", bar: "bg-ccr-blue" },
  // Ciel (le personnage bleu clair du logo).
  sky: { panel: "bg-gradient-to-br from-[#e4f4fc] to-[#c6e7f8]", blob: "bg-ccr-sky/30", icon: "text-ccr-blue", chip: "bg-ccr-sky/15 text-ccr-blue", link: "text-ccr-blue", bar: "bg-ccr-sky" },
  // Veille de prière : nuit encre, lumière or.
  night: { panel: "bg-gradient-to-br from-ccr-ink to-[#3a2f24]", blob: "bg-ccr-gold-light/20", icon: "text-ccr-gold-light", chip: "bg-ccr-ink/10 text-ccr-ink", link: "text-ccr-ink", bar: "bg-ccr-ink" },
  sunny: { panel: "bg-gradient-to-br from-[#fff8d9] to-[#fde2b0]", blob: "bg-ccr-gold-light/45", icon: "text-[#b85f12]", chip: "bg-ccr-gold-light/25 text-[#9a6a0c]", link: "text-[#9a6a0c]", bar: "bg-gradient-to-r from-ccr-gold-light to-ccr-orange" },
  // Les enfants : toutes les couleurs du logo.
  spectrum: { panel: "bg-gradient-to-br from-[#e4f4fc] via-[#fce7f0] to-[#fff4dc]", blob: "bg-ccr-sky/25", icon: "text-ccr-blue", chip: "bg-ccr-blue/10 text-ccr-blue", link: "text-ccr-blue", bar: "bg-ccr-spectrum" },
  magenta: { panel: "bg-gradient-to-br from-[#fce7f0] to-[#f8cfe0]", blob: "bg-ccr-magenta/25", icon: "text-ccr-magenta", chip: "bg-ccr-magenta/10 text-ccr-magenta", link: "text-ccr-magenta", bar: "bg-ccr-magenta" },
  // Orange (le bras du personnage jaune du logo).
  orange: { panel: "bg-gradient-to-br from-[#fdeedd] to-[#fbd9b4]", blob: "bg-ccr-orange/30", icon: "text-[#b85f12]", chip: "bg-ccr-orange/15 text-[#b85f12]", link: "text-[#b85f12]", bar: "bg-ccr-orange" },
};
