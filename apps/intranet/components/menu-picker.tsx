"use client";

import { useEffect, useRef, useState } from "react";
import type { MenuStyle, MenuTone } from "@/lib/menu";
import { Icon } from "./icons";

const STYLES: { key: MenuStyle; label: string; text: string }[] = [
  { key: "lateral", label: "Latéral", text: "Toutes les rubriques visibles, repliable" },
  { key: "rail", label: "Rail", text: "Une fine colonne d'icônes flottante" },
  { key: "haut", label: "Barre haute", text: "Des pastilles en haut, page plus large" },
];

// Petit dessin de chaque menu.
function Sketch({ style, tone }: { style: MenuStyle; tone: MenuTone }) {
  const bar = tone === "clair" ? "bg-white ring-1 ring-ccr-ink/20" : "bg-ccr-ink";
  return (
    <span aria-hidden="true" className="relative block h-16 w-24 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-ccr-sky/30 via-ccr-cream to-ccr-orange/30 ring-1 ring-ccr-ink/10">
      <span className={`absolute ${bar} ${style === "lateral" ? "bottom-1 left-1 top-1 w-6 rounded-md" : style === "rail" ? "left-1.5 top-1/2 h-10 w-2.5 -translate-y-1/2 rounded-full" : "left-1.5 right-1.5 top-1.5 h-2.5 rounded-full"}`} />
      <span className={`absolute rounded bg-white/90 ${style === "haut" ? "left-1.5 top-6 h-8 w-9" : style === "rail" ? "left-6 top-2 h-12 w-7" : "left-9 top-2 h-12 w-6"}`} />
      <span className={`absolute rounded bg-white/90 ${style === "haut" ? "right-1.5 top-6 h-8 w-10" : "right-1.5 top-2 h-12 w-6"}`} />
    </span>
  );
}

// Choix de l'apparence du menu : l'effet est immédiat, pour comparer.
export function MenuPicker({ style, tone, onStyle, onTone, dark }: { style: MenuStyle; tone: MenuTone; onStyle: (s: MenuStyle) => void; onTone: (t: MenuTone) => void; dark?: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", out);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", out);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label="Changer de menu"
        aria-expanded={open}
        title="Changer de menu"
        className={`flex h-10 items-center gap-2 rounded-full px-3 text-sm font-semibold ${dark ? "bg-[rgb(var(--nav)/0.08)] hover:bg-[rgb(var(--nav)/0.15)]" : "glass-card text-ccr-ink hover:text-ccr-magenta"}`}
      >
        <Icon name="menu" className="h-5 w-5" />
        {dark ? null : "Menu"}
      </button>
      {open ? (
        <div className="ccr-pop absolute right-0 top-12 z-[60] w-80 rounded-3xl border border-ccr-ink/5 bg-[#fff] p-4 text-ccr-ink shadow-2xl shadow-ccr-ink/20">
          <p className="font-display text-base font-bold">Choisissez votre menu</p>
          <p className="text-xs text-ccr-ink/70">Essayez-les : le changement est immédiat et gardé sur cet appareil.</p>
          <div role="radiogroup" aria-label="Type de menu" className="mt-3 space-y-2">
            {STYLES.map((s) => (
              <button
                key={s.key}
                type="button"
                role="radio"
                aria-checked={style === s.key}
                onClick={() => onStyle(s.key)}
                className={`flex w-full items-center gap-3 rounded-2xl p-2 text-left transition-colors ${style === s.key ? "bg-ccr-gold/15 ring-2 ring-ccr-gold" : "ring-1 ring-ccr-ink/10 hover:bg-ccr-cream"}`}
              >
                <Sketch style={s.key} tone={tone} />
                <span className="min-w-0">
                  <span className="block text-sm font-bold">{s.label}</span>
                  <span className="block text-xs text-ccr-ink/70">{s.text}</span>
                </span>
              </button>
            ))}
          </div>
          <div role="radiogroup" aria-label="Teinte du menu" className="mt-3 grid grid-cols-2 gap-1 rounded-full bg-ccr-cream p-1">
            {(["sombre", "clair"] as const).map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={tone === t}
                onClick={() => onTone(t)}
                className={`flex items-center justify-center gap-2 rounded-full py-2 text-sm font-semibold ${tone === t ? "bg-ccr-ink text-ccr-cream" : "text-ccr-ink/70"}`}
              >
                <Icon name={t === "clair" ? "sun" : "moon"} className="h-4 w-4" /> {t === "clair" ? "Clair" : "Sombre"}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
