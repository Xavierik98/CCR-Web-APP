// Couleurs des départements et lien pour les rejoindre (vitrine animée).
import type { Departement } from "../../_data/departements";
import { buildWhatsAppLink } from "../../_data/whatsapp";

export function joinLink(nom: string) {
  const message = `Bonjour, je souhaite rejoindre le département "${nom}". Pouvez-vous me recontacter ?`;
  return buildWhatsAppLink(message, nom);
}

// Couleur de chaque département, prise uniquement dans le logo CCR
// (or, jaune, orange, magenta, bleu, ciel, crème, encre).
export const COULEURS: Record<Departement["couleur"], { pastille: string; icon: string; bar: string; bouton: string; fond: string }> = {
  gold: { pastille: "bg-ccr-gold", icon: "text-ccr-ink", bar: "bg-ccr-gold", bouton: "bg-ccr-gold text-ccr-ink", fond: "from-ccr-gold/25" },
  blue: { pastille: "bg-ccr-blue", icon: "text-ccr-cream", bar: "bg-ccr-blue", bouton: "bg-ccr-blue text-white", fond: "from-ccr-blue/20" },
  sky: { pastille: "bg-ccr-sky", icon: "text-ccr-ink", bar: "bg-ccr-sky", bouton: "bg-ccr-sky text-ccr-ink", fond: "from-ccr-sky/25" },
  night: { pastille: "bg-ccr-ink", icon: "text-ccr-gold-light", bar: "bg-ccr-ink", bouton: "bg-ccr-ink text-ccr-gold-light", fond: "from-ccr-ink/15" },
  sunny: { pastille: "bg-ccr-gold-light", icon: "text-ccr-ink", bar: "bg-gradient-to-r from-ccr-gold-light to-ccr-orange", bouton: "bg-gradient-to-r from-ccr-gold-light to-ccr-orange text-ccr-ink", fond: "from-ccr-gold-light/30" },
  spectrum: { pastille: "bg-ccr-spectrum", icon: "text-ccr-cream", bar: "bg-ccr-spectrum", bouton: "bg-ccr-ink text-ccr-cream", fond: "from-ccr-pink/25" },
  magenta: { pastille: "bg-ccr-magenta", icon: "text-ccr-cream", bar: "bg-ccr-magenta", bouton: "bg-ccr-magenta text-white", fond: "from-ccr-magenta/20" },
  orange: { pastille: "bg-ccr-orange", icon: "text-ccr-ink", bar: "bg-ccr-orange", bouton: "bg-ccr-orange text-ccr-ink", fond: "from-ccr-orange/25" },
};
