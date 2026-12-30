"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { signOut } from "@/app/(auth)/login/actions";
import type { NavItem } from "@/lib/menu";
import { Icon } from "./icons";
import { InstallButton } from "./install";

export type Person = { name: string; role: string; email: string; initials: string };

// Une couleur du logo par rubrique, toujours la même d'un menu à l'autre.
const TINTS = ["bg-ccr-gold/20", "bg-ccr-magenta/20", "bg-ccr-sky/20", "bg-ccr-orange/20", "bg-ccr-blue/25", "bg-ccr-pink/25"];

export function Badge({ n, className = "" }: { n?: number; className?: string }) {
  if (!n) return null;
  return <span className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-ccr-magenta px-1.5 text-[11px] font-black text-white ${className}`}>{n}</span>;
}

export const total = (items: NavItem[]) => items.reduce((s, i) => s + (i.count ?? 0), 0);

// Sous-menu : pictogramme coloré, intitulé, compteur.
export function SubMenu({ title, items, active, onNavigate }: { title: string; items: NavItem[]; active?: string; onNavigate: () => void }) {
  return (
    <div>
      <p className="px-3 pb-1 pt-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[rgb(var(--nav)/0.65)]">{title}</p>
      {items.map((item, i) => (
        <Link
          key={item.href}
          href={item.href}
          onClick={onNavigate}
          aria-current={item.href === active ? "page" : undefined}
          className={`flex items-center gap-3 rounded-2xl px-2.5 py-2 text-sm font-medium transition-colors hover:bg-[rgb(var(--nav)/0.08)] ${item.href === active ? "bg-[rgb(var(--nav)/0.12)] font-semibold" : ""}`}
        >
          <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${TINTS[i % TINTS.length]}`}>
            <Icon name={item.icon} className="h-4 w-4" />
          </span>
          <span className="min-w-0 flex-1 truncate">{item.label}</span>
          <Badge n={item.count} />
        </Link>
      ))}
    </div>
  );
}

// Panneau qui s'ouvre au clic, se ferme au clic dehors ou avec Échap.
export function Pop({
  label,
  trigger,
  triggerClass,
  panelClass,
  children,
  onEnter,
}: {
  label: string;
  trigger: ReactNode;
  triggerClass: string;
  panelClass: string;
  children: (close: () => void) => ReactNode;
  onEnter?: () => void;
}) {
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
      <button type="button" aria-label={label} aria-expanded={open} onMouseEnter={onEnter} onClick={() => setOpen(!open)} className={triggerClass}>
        {trigger}
      </button>
      {open ? <div className={`nav-panel nav-pop absolute z-[60] rounded-3xl p-2 ${panelClass}`}>{children(() => setOpen(false))}</div> : null}
    </div>
  );
}

export function Profile({ person, siteUrl }: { person: Person; siteUrl: string }) {
  return (
    <div className="p-2">
      <p className="truncate text-sm font-semibold">{person.name}</p>
      <p className="text-xs text-[rgb(var(--nav-accent))]">{person.role}</p>
      <p className="truncate text-xs text-[rgb(var(--nav)/0.7)]">{person.email}</p>
      <Link href="/securite" className="mt-3 flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-medium hover:bg-[rgb(var(--nav)/0.08)]">
        <Icon name="shield" className="h-4 w-4" /> Face ID et sécurité
      </Link>
      <InstallButton className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-sm font-medium hover:bg-[rgb(var(--nav)/0.08)]" />
      <a href={siteUrl} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-medium hover:bg-[rgb(var(--nav)/0.08)]">
        <Icon name="arrow" className="h-4 w-4 -rotate-45" /> Voir le site web
      </a>
      <form action={signOut}>
        <button type="submit" className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-sm font-medium hover:bg-[rgb(var(--nav)/0.08)]">
          <Icon name="logout" className="h-4 w-4" /> Se déconnecter
        </button>
      </form>
    </div>
  );
}

export function Avatar({ initials, className = "h-10 w-10" }: { initials: string; className?: string }) {
  return <span className={`flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-ccr-gold-light to-ccr-orange text-xs font-bold text-ccr-ink ${className}`}>{initials}</span>;
}
