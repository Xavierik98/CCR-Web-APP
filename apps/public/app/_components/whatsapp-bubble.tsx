import { buildWhatsAppLink } from "../_data/whatsapp";
import { Icon } from "./icon";

// Bouton rond toujours accessible : une question, une conversation.
export function WhatsAppBubble() {
  return (
    <a
      href={buildWhatsAppLink("Bonjour CCR Famille, j'ai une question.")}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Nous écrire sur WhatsApp"
      className="group fixed bottom-5 left-5 z-40 flex h-12 items-center gap-2 rounded-full bg-gradient-to-r from-ccr-sky to-ccr-blue px-3.5 text-sm font-semibold text-white shadow-lg shadow-ccr-blue/30 transition-transform hover:-translate-y-0.5 print:hidden"
    >
      <Icon name="whatsapp" className="h-5 w-5" />
      <span className="hidden md:inline">Une question ?</span>
    </a>
  );
}
