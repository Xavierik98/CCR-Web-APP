"use client";

import { useState } from "react";
import { WA_BUTTON, WhatsAppGlyph } from "./whatsapp-glyph";

type Variant = { key: string; label: string; url: string; svg: string; png: string; file: string; message: string; help: string; big?: string };

// Lien et QR code à partager (affiche, annonce, WhatsApp), avec un choix
// entre plusieurs publics : membres ou nouveaux venus.
export function SharePoster({ title, variants }: { title: string; variants: Variant[] }) {
  const [current, setCurrent] = useState(variants[0].key);
  const [copied, setCopied] = useState(false);
  const v = variants.find((x) => x.key === current) ?? variants[0];
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
      <div
        className="w-40 shrink-0 self-center rounded-xl border border-ccr-ink/10 bg-white p-2 sm:self-auto"
        // SVG généré côté serveur par la bibliothèque qrcode (aucun contenu saisi par un tiers).
        dangerouslySetInnerHTML={{ __html: v.svg }}
      />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold">{title}</h2>
          <div className="flex rounded-full bg-ccr-ink/5 p-1" role="tablist" aria-label="Public">
            {variants.map((x) => (
              <button
                key={x.key}
                type="button"
                role="tab"
                aria-selected={x.key === current}
                onClick={() => setCurrent(x.key)}
                className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${x.key === current ? "bg-gradient-to-r from-ccr-gold-light to-ccr-orange text-ccr-ink shadow" : "text-ccr-ink/60 hover:text-ccr-ink"}`}
              >
                {x.label}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-1 text-sm text-ccr-ink/70">{v.help}</p>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(v.url);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {}
          }}
          title="Copier le lien"
          className="mt-3 block w-full break-all rounded-lg bg-ccr-cream px-3 py-2 text-left font-mono text-sm hover:bg-ccr-gold/10"
        >
          {v.url} <span className="font-body text-xs font-semibold text-ccr-magenta">{copied ? "copié" : "copier"}</span>
        </button>
        <div className="mt-3 flex flex-wrap gap-2 text-sm font-semibold">
          {v.big ? (
            <a href={v.big} className="rounded-full bg-gradient-to-r from-ccr-gold-light to-ccr-orange px-4 py-2 text-ccr-ink shadow">Afficher en grand</a>
          ) : null}
          <a href={v.url} target="_blank" rel="noreferrer" className="rounded-full border border-ccr-ink/15 bg-white px-4 py-2 hover:border-ccr-ink">Ouvrir le formulaire</a>
          <a href={v.png} download={v.file} className="rounded-full bg-ccr-ink px-4 py-2 text-ccr-cream hover:bg-ccr-ink/85">Télécharger le QR code (affiche)</a>
          <a href={`https://wa.me/?text=${encodeURIComponent(`${v.message} ${v.url}`)}`} target="_blank" rel="noreferrer" className={`inline-flex items-center gap-2 rounded-full px-4 py-2 ${WA_BUTTON}`}>
            <WhatsAppGlyph /> Partager sur WhatsApp
          </a>
        </div>
      </div>
    </div>
  );
}
