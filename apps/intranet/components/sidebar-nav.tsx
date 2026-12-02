"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

export type NavItem = { href: string; label: string; icon: IconName; count?: number };

// Liste verticale des rubriques : colonne de gauche sur ordinateur, menu
// plein écran sur téléphone.
export function SidebarNav({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-2 md:flex-1 md:gap-0.5 md:overflow-y-auto md:px-3 md:pb-3">
      {items.map((item) => {
        const seg = (p: string) => p.split("/")[1];
        // La rubrique la plus précise l'emporte (Connexions plutôt qu'Accès et rôles).
        const within = (h: string) => pathname === h || pathname.startsWith(`${h}/`);
        const best = items.filter((i) => within(i.href)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
        const active = best ? item.href === best : seg(pathname) === seg(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
            className={`group flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-all duration-150 active:scale-95 md:px-3 md:py-2 ${
              active
                ? "bg-gradient-to-r from-ccr-gold-light via-ccr-gold to-ccr-orange font-semibold text-ccr-ink shadow-lg shadow-ccr-orange/25"
                : "text-ccr-cream/70 hover:bg-ccr-cream/[0.08] hover:text-ccr-cream md:hover:bg-ccr-cream/[0.07]"
            }`}
          >
            <Icon name={item.icon} className={`h-5 w-5 shrink-0 md:h-[18px] md:w-[18px] ${active ? "text-ccr-ink" : "text-ccr-cream/50 group-hover:text-ccr-gold-light transition-colors"}`} />
            <span className="flex-1 md:text-sm">{item.label}</span>
            {item.count ? (
              <span
                className={`ml-auto inline-flex h-6 min-w-6 items-center justify-center rounded-full px-2 text-xs font-black transition-all ${
                  active
                    ? "bg-ccr-ink/15 text-ccr-ink"
                    : "bg-gradient-to-br from-ccr-pink to-ccr-magenta text-white shadow-lg shadow-ccr-magenta/25"
                }`}
              >
                {item.count}
              </span>
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}
