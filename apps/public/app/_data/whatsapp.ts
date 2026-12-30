// Boutons WhatsApp du site. Le lien passe par l'intranet, qui lit dans la base
// le numéro de la personne désignée et ouvre la conversation : aucun numéro
// n'est écrit dans le code ni dans les pages. La personne se choisit dans
// l'intranet, rubrique « Messages du site ».
const INTRANET_URL = process.env.NEXT_PUBLIC_INTRANET_URL ?? "https://ccr-famille-intranet.vercel.app";

export function buildWhatsAppLink(message: string): string {
  return `${INTRANET_URL}/api/whatsapp?texte=${encodeURIComponent(message)}`;
}
