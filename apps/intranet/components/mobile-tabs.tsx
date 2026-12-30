"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { activeHref, type NavItem } from "@/lib/menu";
import { Icon } from "./icons";
import { Badge } from "./nav-parts";

const SHORT: Record<string, string> = { "/tableau-de-bord": "Accueil", "/mes-taches": "Tâches", "/departements": "Départ.", "/fiches": "Fiches" };
const ORDER = ["/tableau-de-bord", "/membres", "/presences", "/mes-taches", "/departements", "/suivi", "/collecte"];

// Téléphone : barre de verre en bas, sous le pouce. Quatre rubriques selon le
// rôle, et la recherche au centre.
export function MobileTabs({ items, onSearch }: { items: NavItem[]; onSearch: () => void }) {
  const active = activeHref(items, usePathname());
  const tabs = ORDER.map((h) => items.find((i) => i.href === h)).filter((i): i is NavItem => !!i).slice(0, 4);
  const tab = (i: NavItem) => (
    <Link key={i.href} href={i.href} aria-current={i.href === active ? "page" : undefined} className={`relative flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-2xl py-2 text-[11px] font-semibold transition-colors active:scale-95 ${i.href === active ? "bg-[rgb(var(--nav)/0.12)]" : "text-[rgb(var(--nav)/0.75)]"}`}>
      <Icon name={i.icon} className={`h-5 w-5 ${i.href === active ? "text-[rgb(var(--nav-accent))]" : ""}`} />
      <span className="max-w-full truncate px-0.5">{SHORT[i.href] ?? i.label}</span>
      <Badge n={i.count} className="absolute right-1 top-0.5 !h-4 !min-w-4 !px-1 !text-[10px]" />
    </Link>
  );
  return (
    <nav aria-label="Accès rapide" className="nav-panel fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+0.75rem)] z-40 mx-auto flex max-w-md items-center gap-1 rounded-[26px] p-1.5 print:hidden md:hidden">
      {tabs.slice(0, 2).map(tab)}
      <button type="button" onClick={onSearch} aria-label="Rechercher" className="mx-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-ccr-gold-light to-ccr-orange text-ccr-ink shadow-lg shadow-ccr-orange/30 active:scale-95">
        <Icon name="search" className="h-5 w-5" />
      </button>
      {tabs.slice(2).map(tab)}
    </nav>
  );
}
