"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "@/app/(auth)/login/actions";
import { Icon } from "./icons";
import { InstallButton } from "./install";
import { NotificationBell } from "./live-notifications";
import type { NavItem } from "@/lib/menu";
import { SidebarNav } from "./sidebar-nav";

export function MobileHeader({
  items,
  name,
  role,
  email,
  initials,
  siteUrl,
  onSearch,
}: {
  items: NavItem[];
  name: string;
  role: string;
  email: string;
  initials: string;
  siteUrl: string;
  onSearch: () => void;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const current =
    [...items].sort((a, b) => b.href.length - a.href.length).find((i) => pathname === i.href || pathname.startsWith(`${i.href}/`)) ??
    items.find((i) => pathname.split("/")[1] === i.href.split("/")[1]);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    // Le conteneur lui-même reste collé en haut : un « sticky » placé sur un
    // enfant ne colle que dans la hauteur de son parent.
    <div className={`sticky top-0 md:hidden print:hidden ${open ? "z-[70]" : "z-40"}`}>
      <header className="relative bg-ccr-ink/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl backdrop-saturate-150">
        <div className="flex h-16 items-center justify-between px-4">
          {/* Logo + section */}
          <Link href="/tableau-de-bord" aria-label="CCR Casablanca, retour au tableau de bord" className="flex min-w-0 flex-1 items-center gap-3">
            <Image src="/logo-ccr-famille.png" alt="" width={20} height={36} className="h-9 w-auto" />
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-black leading-6 text-ccr-cream">{current?.label ?? "Tableau de bord"}</p>
              <p className="text-xs font-medium text-ccr-gold-light/70">CCR Casablanca</p>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-1">
          <NotificationBell dark />
          {/* Menu button avec notifications */}
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Menu"
            className="group relative flex items-center gap-2 px-3 py-2 rounded-full active:scale-95 transition-all duration-150 hover:bg-ccr-cream/10"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-ccr-gold-light to-ccr-orange text-xs font-bold text-ccr-ink shadow-lg shadow-ccr-orange/25">
              {initials}
            </span>
          </button>
          </div>
        </div>
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[2px] bg-ccr-spectrum opacity-90" />
      </header>

      {/* Menu fullscreen drawer avec animations fluides */}
      <div
        className={`fixed inset-0 z-50 flex flex-col overflow-hidden transition-all duration-300 ease-out ${
          open ? "visible opacity-100" : "pointer-events-none invisible opacity-0"
        }`}
        aria-hidden={!open}
      >
        {/* Backdrop */}
        <div
          className={`absolute inset-0 bg-ccr-ink/70 backdrop-blur-sm transition-all duration-300 ${open ? "opacity-100" : "opacity-0"}`}
          onClick={() => setOpen(false)}
        />

        {/* Menu content */}
        <div className={`menu-sombre glass-dark relative z-10 ml-auto flex h-full w-full max-w-xs flex-col overflow-hidden text-ccr-cream transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${open ? "translate-x-0" : "translate-x-full"}`}>
          <span aria-hidden="true" className="ccr-sidebar-glow" />
          {/* Header */}
          <div className="relative flex h-16 shrink-0 items-center justify-between border-b border-ccr-cream/10 px-4 pt-[env(safe-area-inset-top)] box-content">
            <div className="flex items-center gap-3">
              <Image src="/logo-ccr-famille.png" alt="" width={20} height={36} className="h-8 w-auto" />
              <span className="font-display text-lg font-black">Menu</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fermer"
              className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-ccr-cream/10 active:scale-90 transition-all duration-150 text-2xl font-light"
            >
              ×
            </button>
          </div>

          {/* Profile card */}
          <div className="relative mx-4 mt-4 mb-2 rounded-2xl bg-gradient-to-br from-ccr-gold/10 to-ccr-magenta/10 border border-ccr-cream/10 p-4 backdrop-blur">
            <div className="flex items-start gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-ccr-gold to-ccr-gold/80 text-sm font-black text-ccr-ink shadow-lg">
                {initials}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-bold text-ccr-cream leading-tight">{name}</p>
                <p className="text-xs text-ccr-gold-light font-medium">{role}</p>
                <p className="text-[11px] text-ccr-cream/40 mt-1 truncate">{email}</p>
              </div>
            </div>
          </div>

          {/* Navigation */}
          <div className="relative flex-1 overflow-y-auto px-3 py-3">
            <button type="button" onClick={() => { setOpen(false); onSearch(); }} className="mb-3 flex w-full items-center gap-3 rounded-2xl bg-white/[0.08] px-4 py-3 text-sm text-ccr-cream/75 ring-1 ring-white/10">
              <Icon name="search" className="h-5 w-5" /> Rechercher…
            </button>
            <SidebarNav items={items} onNavigate={() => setOpen(false)} />
          </div>

          {/* Actions */}
          <div className="relative shrink-0 space-y-2 border-t border-ccr-cream/10 p-4 pb-[calc(env(safe-area-inset-bottom)+1rem)]">
            <InstallButton className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-ccr-gold to-ccr-gold-light py-3 text-sm font-bold text-ccr-ink transition-transform active:scale-95" />
            <a
              href={siteUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl bg-ccr-blue/20 hover:bg-ccr-blue/30 border border-ccr-blue/30 py-3 font-semibold text-sm text-ccr-cream transition-colors active:scale-95"
            >
              Voir le site
              <Icon name="arrow" className="h-4 w-4 -rotate-45" />
            </a>
            <form action={signOut}>
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-ccr-magenta to-ccr-magenta/70 hover:from-ccr-magenta/90 hover:to-ccr-magenta/60 py-3 font-bold text-sm text-white shadow-lg shadow-ccr-magenta/30 transition-all active:scale-95"
              >
                <Icon name="logout" className="h-4 w-4" />
                Déconnexion
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
