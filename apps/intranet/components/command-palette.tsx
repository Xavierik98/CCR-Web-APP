"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { NavItem } from "@/lib/menu";
import { Icon, type IconName } from "./icons";

type Hit = { href: string; label: string; sub?: string; icon: IconName };
const plain = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Recherche partout (⌘K ou Ctrl K) : rubriques, membres, départements. Le
// serveur ne renvoie que ce que le rôle de la personne peut ouvrir.
export function CommandPalette({ items, onClose }: { items: NavItem[]; onClose: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [found, setFound] = useState<Hit[]>([]);
  const [busy, setBusy] = useState(false);
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    input.current?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
      before?.focus?.();
    };
  }, []);

  useEffect(() => {
    setAt(0);
    if (q.trim().length < 2) {
      setFound([]);
      setBusy(false);
      return;
    }
    const stop = new AbortController();
    setBusy(true);
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/recherche?q=${encodeURIComponent(q)}`, { signal: stop.signal });
        setFound(r.ok ? ((await r.json()) as { items: Hit[] }).items : []);
        setBusy(false);
      } catch {
        if (!stop.signal.aborted) setBusy(false);
      }
    }, 180);
    return () => {
      clearTimeout(t);
      stop.abort();
    };
  }, [q]);

  const pages: Hit[] = items.filter((i) => plain(i.label).includes(plain(q.trim()))).map((i) => ({ href: i.href, label: i.label, sub: i.group, icon: i.icon }));
  const hits = [...found, ...pages].slice(0, 30);
  const go = (h?: Hit) => {
    if (!h) return;
    onClose();
    router.push(h.href);
  };
  const key = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") onClose();
    else if (e.key === "ArrowDown") setAt((v) => Math.min(v + 1, hits.length - 1));
    else if (e.key === "ArrowUp") setAt((v) => Math.max(v - 1, 0));
    else if (e.key === "Enter") go(hits[at]);
    else return;
    e.preventDefault();
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Rechercher" className="fixed inset-0 z-[80] flex items-start justify-center p-3 pt-[calc(env(safe-area-inset-top)+1rem)] md:pt-[12vh]">
      <button type="button" tabIndex={-1} aria-label="Fermer la recherche" onClick={onClose} className="absolute inset-0 bg-ccr-ink/50 backdrop-blur-sm" />
      <div className="ccr-pop relative flex max-h-[75vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-[#fff] text-ccr-ink shadow-2xl">
        <div className="flex items-center gap-3 border-b border-ccr-ink/10 px-4">
          <Icon name="search" className="h-5 w-5 shrink-0 text-ccr-ink/65" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={key}
            role="combobox"
            aria-expanded="true"
            aria-controls="resultats"
            aria-activedescendant={hits.length ? `resultat-${at}` : undefined}
            aria-label="Rechercher une personne, un département ou une rubrique"
            placeholder="Une personne, un département, une rubrique…"
            autoComplete="off"
            className="min-w-0 flex-1 bg-transparent py-4 text-base outline-none"
          />
          <button type="button" onClick={onClose} className="rounded-lg bg-ccr-cream px-2 py-1 text-xs font-semibold text-ccr-ink/70">Fermer</button>
        </div>
        <ul id="resultats" role="listbox" aria-label="Résultats" className="overflow-y-auto p-2">
          {hits.map((h, i) => (
            <li key={`${h.href}${h.label}`} id={`resultat-${i}`} role="option" aria-selected={i === at} onMouseEnter={() => setAt(i)} onClick={() => go(h)} className={`flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 ${i === at ? "bg-ccr-gold/15" : ""}`}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-ccr-cream text-ccr-ink/80"><Icon name={h.icon} className="h-4 w-4" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{h.label}</span>
                {h.sub ? <span className="block truncate text-xs text-ccr-ink/70">{h.sub}</span> : null}
              </span>
            </li>
          ))}
          {!hits.length ? <li className="px-3 py-6 text-center text-sm text-ccr-ink/70">{busy ? "Recherche…" : "Aucun résultat."}</li> : null}
        </ul>
      </div>
    </div>
  );
}
