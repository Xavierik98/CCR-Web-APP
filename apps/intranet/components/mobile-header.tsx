"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "@/app/(auth)/login/actions";
import { Icon } from "./icons";
import { SidebarNav, type NavItem } from "./sidebar-nav";

// Téléphone : barre du haut compacte (logo, notifications, menu) et menu
// plein écran avec toutes les rubriques, le profil et la déconnexion.
export function MobileHeader({
  items,
  name,
  role,
  email,
  initials,
  siteUrl,
}: {
  items: NavItem[];
  name: string;
  role: string;
  email: string;
  initials: string;
  siteUrl: string;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const pending = items.reduce((s, i) => s + (i.count ?? 0), 0);
  const current = items.find((i) => pathname === i.href || pathname.split("/")[1] === i.href.split("/")[1]);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="md:hidden print:hidden">
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 bg-ccr-ink px-4 text-ccr-cream">
        <div className="flex min-w-0 items-center gap-2.5">
          <Image src="/logo-ccr-famille.png" alt="" width={20} height={36} className="h-8 w-auto" />
          <div className="min-w-0 leading-tight">
            <p className="font-display text-base font-bold">CCR Famille</p>
            <p className="truncate text-[10px] text-ccr-gold-light/80">{current?.label ?? "Espace gestion"}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ouvrir le menu"
          className="relative flex h-10 items-center gap-2 rounded-full bg-ccr-cream/10 pl-1 pr-3 text-sm font-semibold"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ccr-gold text-xs font-bold text-ccr-ink">{initials}</span>
          Menu
          {pending ? <span className="absolute -right-1 -top-1 rounded-full bg-ccr-magenta px-1.5 text-[10px] font-bold text-white">{pending}</span> : null}
        </button>
      </header>

      <div
        className={`fixed inset-0 z-50 flex flex-col bg-ccr-ink text-ccr-cream transition-all duration-300 ${open ? "opacity-100" : "pointer-events-none translate-y-2 opacity-0"}`}
        aria-hidden={!open}
      >
        <div className="flex h-14 shrink-0 items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <Image src="/logo-ccr-famille.png" alt="" width={20} height={36} className="h-8 w-auto" />
            <p className="font-display text-base font-bold">CCR Famille</p>
          </div>
          <button type="button" onClick={() => setOpen(false)} aria-label="Fermer le menu" className="flex h-10 w-10 items-center justify-center rounded-full bg-ccr-cream/10 text-xl">
            ×
          </button>
        </div>
        <div className="mx-4 mb-3 flex items-center gap-3 rounded-2xl bg-ccr-cream/[0.06] p-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ccr-gold text-sm font-bold text-ccr-ink">{initials}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{name}</p>
            <p className="truncate text-xs text-ccr-gold-light">{role}</p>
            <p className="truncate text-[11px] text-ccr-cream/50">{email}</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto pb-4">
          <SidebarNav items={items} onNavigate={() => setOpen(false)} />
        </div>
        <div className="grid shrink-0 grid-cols-2 gap-2 border-t border-ccr-cream/10 p-4">
          <a href={siteUrl} target="_blank" rel="noreferrer" className="flex items-center justify-center gap-1.5 rounded-xl bg-ccr-cream/10 py-3 text-sm font-semibold">
            Voir le site <Icon name="arrow" className="h-4 w-4 -rotate-45" />
          </a>
          <form action={signOut}>
            <button type="submit" className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-ccr-magenta/90 py-3 text-sm font-semibold text-white">
              <Icon name="logout" className="h-4 w-4" /> Déconnexion
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
