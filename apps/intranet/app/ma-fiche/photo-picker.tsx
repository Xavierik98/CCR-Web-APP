"use client";

import { useRef, useState } from "react";

// Photo pour le badge : prise ou choisie sur le téléphone, recadrée en
// portrait 4:5 et réduite dans le navigateur avant l'envoi.
export function PhotoPicker() {
  const input = useRef<HTMLInputElement>(null);
  const [data, setData] = useState("");
  const [busy, setBusy] = useState(false);

  async function pick(file: File) {
    setBusy(true);
    try {
      const bmp = await createImageBitmap(file);
      const W = 600, H = 750;
      const scale = Math.max(W / bmp.width, H / bmp.height);
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const ctx = c.getContext("2d")!;
      // Recadrage centré, un peu vers le haut (le visage).
      const dw = bmp.width * scale, dh = bmp.height * scale;
      ctx.drawImage(bmp, (W - dw) / 2, Math.min(0, (H - dh) / 3), dw, dh);
      setData(c.toDataURL("image/jpeg", 0.85));
    } catch {
      setData("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-4">
      <button type="button" onClick={() => input.current?.click()} className="relative h-[100px] w-[80px] shrink-0 overflow-hidden rounded-xl border-2 border-dashed border-ccr-ink/20 bg-ccr-cream text-ccr-ink/40 hover:border-ccr-gold">
        {data ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={data} alt="Votre photo" className="h-full w-full object-cover" />
        ) : (
          <svg viewBox="0 0 24 24" className="mx-auto h-8 w-8" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true"><circle cx="12" cy="9" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
        )}
      </button>
      <div className="min-w-0 text-sm">
        <button type="button" onClick={() => input.current?.click()} className="rounded-full border border-ccr-ink/15 bg-white px-4 py-2 font-semibold hover:border-ccr-ink">
          {busy ? "Préparation…" : data ? "Changer la photo" : "Ajouter ma photo"}
        </button>
        <p className="mt-1 text-xs text-ccr-ink/55">De face, visage bien visible, fond clair. Elle servira pour votre badge.</p>
        {data ? (
          <button type="button" onClick={() => setData("")} className="mt-1 text-xs font-semibold text-ccr-magenta hover:underline">Retirer</button>
        ) : null}
      </div>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && pick(e.target.files[0])} />
      <input type="hidden" name="photoData" value={data} />
    </div>
  );
}
