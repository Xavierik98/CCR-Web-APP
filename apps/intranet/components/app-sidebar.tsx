"use client";

import Image from "next/image";
import Link from "next/link";
import { signOut } from "@/app/(auth)/login/actions";
import type { NavItem } from "@/lib/menu";
import { Icon } from "./icons";
import type { Person } from "./nav-parts";
import { SidebarNav } from "./sidebar-nav";

// Menu « Latéral » : panneau de verre posé sur le fond, recherche en haut,
// lumière aux couleurs du logo en bas, repliable en colonne d'icônes.
export function AppSidebar({
  items,
  name,
  role,
  email,
  initials,
  collapsed,
  onCollapse,
  onSearch,
}: Person & { items: NavItem[]; collapsed: boolean; onCollapse: (c: boolean) => void; onSearch: () => void }) {
  return (
    <aside
      className={`relative z-10 hidden shrink-0 p-3 transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] print:hidden md:sticky md:top-0 md:flex md:h-screen ${
        collapsed ? "md:w-[96px]" : "md:w-[284px]"
      }`}
    >
      <div className="nav-panel relative flex h-full w-full flex-col rounded-[28px]">
        <span aria-hidden="true" className="ccr-sidebar-glow" />

        <div className={`relative flex items-center pt-4 ${collapsed ? "flex-col gap-3 px-2" : "gap-3 px-4"}`}>
          <Link href="/tableau-de-bord" title="Retour au tableau de bord" className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-ccr-ink ring-1 ring-[rgb(var(--nav)/0.1)]">
              <Image src="/logo-ccr-famille.png" alt="" width={20} height={36} className="h-8 w-auto" />
            </span>
            {collapsed ? null : (
              <span className="min-w-0">
                <span className="block truncate font-display text-base font-bold leading-tight">CCR Casablanca</span>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-[rgb(var(--nav-accent))]">Espace gestion</span>
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => onCollapse(!collapsed)}
            aria-label={collapsed ? "Déplier le menu" : "Replier le menu"}
            aria-expanded={!collapsed}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[rgb(var(--nav)/0.08)] text-[rgb(var(--nav)/0.75)] ring-1 ring-[rgb(var(--nav)/0.1)] transition-colors hover:bg-[rgb(var(--nav)/0.15)] hover:text-[rgb(var(--nav))]"
          >
            <Icon name="arrow" className={`h-4 w-4 transition-transform duration-500 ${collapsed ? "" : "rotate-180"}`} />
          </button>
        </div>

        {/* Signature : le dégradé des quatre personnages du logo. */}
        <span aria-hidden="true" className={`relative mb-3 mt-4 block h-[3px] rounded-full bg-ccr-spectrum opacity-90 ${collapsed ? "mx-6" : "mx-5"}`} />

        <div className={`relative mb-3 ${collapsed ? "px-2" : "px-3"}`}>
          <button
            type="button"
            onClick={onSearch}
            aria-label="Rechercher"
            className={`flex items-center gap-3 rounded-2xl bg-[rgb(var(--nav)/0.08)] text-sm text-[rgb(var(--nav)/0.75)] ring-1 ring-[rgb(var(--nav)/0.1)] hover:bg-[rgb(var(--nav)/0.12)] ${collapsed ? "mx-auto h-11 w-11 justify-center" : "w-full px-3 py-2.5"}`}
          >
            <Icon name="search" className="h-[18px] w-[18px] shrink-0" />
            {collapsed ? null : (
              <>
                <span className="flex-1 text-left">Rechercher…</span>
                <kbd className="rounded-md bg-[rgb(var(--nav)/0.1)] px-1.5 py-0.5 font-sans text-[10px] font-semibold">Ctrl K</kbd>
              </>
            )}
          </button>
        </div>

        <div className="relative flex min-h-0 flex-1 flex-col">
          <SidebarNav items={items} collapsed={collapsed} />
        </div>

        <div className="relative p-3">
          <div className={`flex items-center gap-3 rounded-2xl bg-[rgb(var(--nav)/0.08)] p-2 ring-1 ring-[rgb(var(--nav)/0.1)] ${collapsed ? "flex-col" : ""}`}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-ccr-gold-light to-ccr-orange text-xs font-bold text-ccr-ink" title={collapsed ? `${name}, ${role}` : undefined}>
              {initials}
            </span>
            {collapsed ? null : (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{name}</p>
                <p className="truncate text-xs leading-tight text-[rgb(var(--nav-accent))]">{role}</p>
                <p className="truncate text-[11px] text-[rgb(var(--nav)/0.65)]">{email}</p>
              </div>
            )}
            <form action={signOut}>
              <button type="submit" title="Se déconnecter" className="rounded-lg p-1.5 text-[rgb(var(--nav)/0.7)] hover:bg-[rgb(var(--nav)/0.1)] hover:text-[rgb(var(--nav))]">
                <Icon name="logout" className="h-4 w-4" />
                <span className="sr-only">Se déconnecter</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </aside>
  );
}
