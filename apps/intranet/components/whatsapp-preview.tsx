import type { ReactNode } from "react";

const render = (line: string): ReactNode[] =>
  line.split(/(\*[^*]+\*|_[^_]+_)/g).map((part, i) =>
    part.startsWith("*") && part.endsWith("*") && part.length > 2 ? (
      <strong key={i}>{part.slice(1, -1)}</strong>
    ) : part.startsWith("_") && part.endsWith("_") && part.length > 2 ? (
      <em key={i}>{part.slice(1, -1)}</em>
    ) : (
      part
    ),
  );

// Aperçu d'un message WhatsApp : *gras* et _italique_ rendus comme dans
// l'app. Avec une image ou un audio, le texte s'affiche en légende, dans la
// même bulle, comme il arrivera dans le canal d'annonces.
export function WhatsAppPreview({ text, image, audioName, className = "" }: { text: string; image?: string | null; audioName?: string | null; className?: string }) {
  return (
    <div className={`overflow-hidden rounded-2xl rounded-tl-sm border border-ccr-ink/10 bg-white text-sm leading-relaxed text-ccr-ink shadow-sm ${className}`}>
      {image ? (
        <div className="p-1 pb-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image} alt="" className="max-h-80 w-full rounded-xl object-cover" />
        </div>
      ) : audioName ? (
        <div className="m-1 mb-0 flex items-center gap-3 rounded-xl bg-ccr-cream px-3 py-3">
          <span className="flex h-10 w-9 shrink-0 items-center justify-center rounded-md bg-ccr-ink/70 text-[9px] font-black text-white">MP3</span>
          <span className="min-w-0">
            <span className="block truncate font-semibold">{audioName}</span>
            <span className="block text-xs text-ccr-ink/50">Audio MP3</span>
          </span>
        </div>
      ) : null}
      <div className="px-3.5 pb-2 pt-2.5">
        {text.split(/\r?\n/).map((line, i) => (
          <p key={i} className={line === "" ? "h-2" : ""}>
            {render(line)}
          </p>
        ))}
        <p className="mt-1 text-right text-[10px] text-ccr-ink/40">Communauté · Annonces</p>
      </div>
    </div>
  );
}
