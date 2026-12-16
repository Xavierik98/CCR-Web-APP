"use client";

import { useState } from "react";
import { WA_BUTTON, WhatsAppGlyph } from "./whatsapp-glyph";

// Texte prêt à envoyer : le copier, ou l'ouvrir directement dans WhatsApp.
export function ShareText({ text, label = "Envoyer sur WhatsApp" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={`https://wa.me/?text=${encodeURIComponent(text)}`}
        target="_blank"
        rel="noreferrer"
        className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${WA_BUTTON}`}
      >
        <WhatsAppGlyph />
        {label}
      </a>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            window.prompt("Copiez le message :", text);
          }
        }}
        className="whitespace-nowrap rounded-full border border-ccr-ink/15 bg-white px-4 py-2 text-sm font-semibold text-ccr-ink hover:border-ccr-ink/30"
      >
        {copied ? "Copié" : "Copier le message"}
      </button>
    </div>
  );
}
