"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { signOut } from "@/app/(auth)/login/actions";
import { Icon } from "./icons";
import { SidebarNav, type NavItem } from "./sidebar-nav";

export const MENU_COOKIE = "ccr-menu";

// Barre latérale de l'ordinateur : panneau de verre sombre posé sur le fond,
// lumière aux couleurs du logo en bas, repliable en colonne d'icônes (le
// choix est gardé sur l'appareil).
export function AppSidebar({
  items,
  name,
  role,
  email,
  initials,
  initialCollapsed,
}: {
  items: NavItem[];
  name: string;
  role: string;
  email: string;
  initials: string;
  initialCollapsed: boolean;
}) {
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const toggle = () => {
    const next = !collapsed;
    setCollapsed(next);
    document.cookie = `${MENU_COOKIE}=${next ? "reduit" : "ouvert"}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <aside
      className={`relative z-10 hidden shrink-0 p-3 transition-[width] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] print:hidden md:sticky md:top-0 md:flex md:h-screen ${
        collapsed ? "md:w-[96px]" : "md:w-[284px]"
      }`}
    >
      <div className="glass-dark relative flex h-full w-full flex-col rounded-[28px] text-ccr-cream">
        <span aria-hidden="true" className="ccr-sidebar-glow" />

        <div className={`relative flex items-center pt-4 ${collapsed ? "flex-col gap-3 px-2" : "gap-3 px-4"}`}>
          <Link href="/tableau-de-bord" title="Retour au tableau de bord" className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/[0.08] ring-1 ring-white/10">
              <Image src="/logo-ccr-famille.png" alt="" width={20} height={36} className="h-8 w-auto" />
            </span>
            {collapsed ? null : (
              <span className="min-w-0">
                <span className="block truncate font-display text-base font-bold leading-tight">CCR Casablanca</span>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.2em] text-ccr-gold-light/80">Espace gestion</span>
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={toggle}
            aria-label={collapsed ? "Déplier le menu" : "Replier le menu"}
            aria-expanded={!collapsed}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-ccr-cream/70 ring-1 ring-white/10 transition-colors hover:bg-white/15 hover:text-ccr-cream"
          >
            <Icon name="arrow" className={`h-4 w-4 transition-transform duration-500 ${collapsed ? "" : "rotate-180"}`} />
          </button>
        </div>

        {/* Signature : le dégradé des quatre personnages du logo. */}
        <span aria-hidden="true" className={`relative mb-3 mt-4 block h-[3px] rounded-full bg-ccr-spectrum opacity-90 ${collapsed ? "mx-6" : "mx-5"}`} />

        <div className="relative flex min-h-0 flex-1 flex-col">
          <SidebarNav items={items} collapsed={collapsed} />
        </div>

        <div className="relative p-3">
          <div className={`flex items-center gap-3 rounded-2xl bg-white/[0.08] p-2 ring-1 ring-white/10 ${collapsed ? "flex-col" : ""}`}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-ccr-gold-light to-ccr-orange text-xs font-bold text-ccr-ink" title={collapsed ? `${name}, ${role}` : undefined}>
              {initials}
            </span>
            {collapsed ? null : (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ccr-cream">{name}</p>
                <p className="truncate text-xs leading-tight text-ccr-gold-light">{role}</p>
                <p className="truncate text-[11px] text-ccr-cream/55">{email}</p>
              </div>
            )}
            <form action={signOut}>
              <button type="submit" title="Se déconnecter" className="rounded-lg p-1.5 text-ccr-cream/60 hover:bg-white/10 hover:text-ccr-cream">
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
