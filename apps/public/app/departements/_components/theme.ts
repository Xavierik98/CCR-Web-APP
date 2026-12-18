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

// Couleur de chaque département, prise uniquement dans le logo CCR
// (or, jaune, orange, magenta, bleu, ciel, crème, encre).
export const COULEURS: Record<Departement["couleur"], { pastille: string; icon: string; bar: string }> = {
  gold: { pastille: "bg-ccr-gold", icon: "text-ccr-ink", bar: "bg-ccr-gold" },
  blue: { pastille: "bg-ccr-blue", icon: "text-ccr-cream", bar: "bg-ccr-blue" },
  sky: { pastille: "bg-ccr-sky", icon: "text-ccr-ink", bar: "bg-ccr-sky" },
  night: { pastille: "bg-ccr-ink", icon: "text-ccr-gold-light", bar: "bg-ccr-ink" },
  sunny: { pastille: "bg-ccr-gold-light", icon: "text-ccr-ink", bar: "bg-gradient-to-r from-ccr-gold-light to-ccr-orange" },
  spectrum: { pastille: "bg-ccr-spectrum", icon: "text-ccr-cream", bar: "bg-ccr-spectrum" },
  magenta: { pastille: "bg-ccr-magenta", icon: "text-ccr-cream", bar: "bg-ccr-magenta" },
  orange: { pastille: "bg-ccr-orange", icon: "text-ccr-ink", bar: "bg-ccr-orange" },
};
