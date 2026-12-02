"use client";

import { useState } from "react";

type Row = { label: string; quantity: string; unit: string; unitPrice: string };
const empty = (): Row => ({ label: "", quantity: "", unit: "", unitPrice: "" });
const UNITS = ["pièce", "lot", "paquet", "carton", "boîte", "sachet", "kg", "g", "litre", "mètre", "rouleau", "heure", "jour", "forfait"];
const num = (v: string) => Number(v.replace(",", ".").replace(/\s/g, "")) || 0;

// Lignes de l'état de besoin (désignation, quantité, unité, prix unitaire
// estimé) avec le total calculé en direct. Envoyées en JSON dans « items ».
export function NeedItems({ initial }: { initial?: { label: string; quantity: number; unit: string | null; unitPrice: number | null }[] }) {
  const [rows, setRows] = useState<Row[]>(
    initial?.length
      ? initial.map((i) => ({ label: i.label, quantity: String(i.quantity), unit: i.unit ?? "", unitPrice: i.unitPrice === null ? "" : String(i.unitPrice) }))
      : [empty(), empty(), empty()],
  );
  const set = (i: number, k: keyof Row, v: string) => setRows((r) => r.map((row, j) => (j === i ? { ...row, [k]: v } : row)));
  const filled = rows.filter((r) => r.label.trim());
  const total = filled.reduce((s, r) => s + (num(r.quantity) || 1) * num(r.unitPrice), 0);
  const input = "w-full rounded-lg border border-ccr-ink/15 bg-white px-2 py-2 text-sm outline-none focus:border-ccr-gold";

  return (
    <div>
      <input
        type="hidden"
        name="items"
        value={JSON.stringify(filled.map((r) => ({ label: r.label.trim(), quantity: num(r.quantity) || 1, unit: r.unit.trim() || null, unitPrice: r.unitPrice.trim() ? num(r.unitPrice) : null })))}
      />
      <div className="hidden grid-cols-[3fr_1.3fr_1fr_1.2fr_auto] gap-2 px-1 text-xs font-semibold text-ccr-ink/50 sm:grid">
        <span>Désignation</span>
        <span>Combien</span>
        <span>En quoi (unité)</span>
        <span>Prix unitaire (MAD)</span>
        <span className="w-6" />
      </div>
      <div className="mt-1 space-y-2">
        {rows.map((r, i) => (
          <div key={i} className="grid grid-cols-[1.2fr_1.15fr_0.9fr_auto] gap-2 rounded-xl border border-ccr-ink/10 p-2 sm:grid-cols-[3fr_1.3fr_1fr_1.2fr_auto] sm:border-0 sm:p-0">
            <label className="col-span-4 sm:col-span-1">
              <span className="mb-0.5 block text-[11px] font-semibold text-ccr-ink/50 sm:hidden">Désignation</span>
              <input value={r.label} onChange={(e) => set(i, "label", e.target.value)} placeholder="Ex. câble micro, rame de papier" className={input} />
            </label>
            <div>
              <span className="mb-0.5 block text-[11px] font-semibold text-ccr-ink/50 sm:hidden">Combien</span>
              <div className="flex h-[38px] items-stretch overflow-hidden rounded-lg border border-ccr-ink/15 bg-white focus-within:border-ccr-gold">
                <button
                  type="button"
                  aria-label="Diminuer la quantité"
                  onClick={() => set(i, "quantity", String(Math.max(1, (num(r.quantity) || 1) - 1)))}
                  className="w-8 shrink-0 text-lg font-semibold text-ccr-ink/60 hover:bg-ccr-cream"
                >
                  −
                </button>
                <input
                  value={r.quantity}
                  onChange={(e) => set(i, "quantity", e.target.value.replace(/[^\d.,]/g, ""))}
                  onFocus={(e) => e.target.select()}
                  inputMode="decimal"
                  placeholder="1"
                  aria-label="Quantité"
                  className="w-full min-w-0 border-x border-ccr-ink/10 bg-transparent px-1 text-center text-sm outline-none"
                />
                <button
                  type="button"
                  aria-label="Augmenter la quantité"
                  onClick={() => set(i, "quantity", String((num(r.quantity) || 0) + 1))}
                  className="w-8 shrink-0 text-lg font-semibold text-ccr-ink/60 hover:bg-ccr-cream"
                >
                  +
                </button>
              </div>
            </div>
            <label>
              <span className="mb-0.5 block text-[11px] font-semibold text-ccr-ink/50 sm:hidden">En quoi</span>
              <select value={r.unit} onChange={(e) => set(i, "unit", e.target.value)} aria-label="Unité" className={input}>
                <option value="">Unité…</option>
                {[...new Set([...UNITS, ...(r.unit && !UNITS.includes(r.unit) ? [r.unit] : [])])].map((u) => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </label>
            <label>
              <span className="mb-0.5 block text-[11px] font-semibold text-ccr-ink/50 sm:hidden">Prix unitaire</span>
              <input value={r.unitPrice} onChange={(e) => set(i, "unitPrice", e.target.value.replace(/[^\d.,\s]/g, ""))} inputMode="decimal" placeholder="MAD" aria-label="Prix unitaire estimé" className={input} />
            </label>
            <button type="button" onClick={() => setRows((x) => (x.length > 1 ? x.filter((_, j) => j !== i) : [empty()]))} className="w-6 self-end pb-2 text-lg leading-none text-ccr-ink/40 hover:text-ccr-magenta" aria-label="Retirer la ligne">
              ×
            </button>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => setRows((x) => [...x, empty()])} className="text-sm font-semibold text-ccr-blue hover:underline">
          + Ajouter une ligne
        </button>
        <p className="text-sm">
          Total estimé : <b className="font-display text-lg">{total.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} MAD</b>
        </p>
      </div>
    </div>
  );
}
