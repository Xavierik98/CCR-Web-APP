"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon, type IconName } from "./icons";

export type NavItem = { href: string; label: string; icon: IconName; count?: number; group?: string };

// Liste verticale des rubriques, rangée par groupes : colonne de gauche sur
// ordinateur (dépliée ou repliée en icônes), menu latéral sur téléphone.
export function SidebarNav({ items, onNavigate, collapsed = false }: { items: NavItem[]; onNavigate?: () => void; collapsed?: boolean }) {
  const pathname = usePathname();
  const seg = (p: string) => p.split("/")[1];
  // La rubrique la plus précise l'emporte (Connexions plutôt qu'Accès et rôles).
  const within = (h: string) => pathname === h || pathname.startsWith(`${h}/`);
  const best = items.filter((i) => within(i.href)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  // Bulle d'aide de la barre repliée, placée en fixe pour ne pas être coupée
  // par le défilement de la liste.
  const [tip, setTip] = useState<{ label: string; count?: number; top: number; left: number } | null>(null);
  const showTip = (item: NavItem) => (e: React.MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>) => {
    if (!collapsed) return;
    const r = e.currentTarget.getBoundingClientRect();
    setTip({ label: item.label, count: item.count, top: r.top + r.height / 2, left: r.right + 14 });
  };

  return (
    <nav className={`flex flex-col gap-1 md:flex-1 md:gap-0.5 md:overflow-y-auto md:overflow-x-visible md:pb-3 ${collapsed ? "md:items-center md:px-2" : "md:px-3"}`}>
      {items.map((item, i) => {
        const active = best ? item.href === best : seg(pathname) === seg(item.href);
        const header = item.group && item.group !== items[i - 1]?.group;
        return (
          <div key={item.href} className={collapsed ? "md:w-full" : undefined}>
            {header ? (
              collapsed ? (
                <span aria-hidden="true" className="mx-auto my-2.5 hidden h-px w-8 bg-ccr-cream/15 md:block" />
              ) : (
                <p className={`px-4 pb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-ccr-cream/40 md:px-3 ${i === 0 ? "pt-1" : "pt-4"}`}>{item.group}</p>
              )
            ) : null}
            <Link
              href={item.href}
              aria-current={active ? "page" : undefined}
              aria-label={collapsed ? item.label : undefined}
              onClick={onNavigate}
              onMouseEnter={showTip(item)}
              onMouseLeave={() => setTip(null)}
              onFocus={showTip(item)}
              onBlur={() => setTip(null)}
              className={`group relative flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-[background-color,color,transform] duration-200 active:scale-[0.97] md:py-2 ${
                collapsed ? "md:mx-auto md:h-11 md:w-11 md:justify-center md:px-0" : "md:px-3"
              } ${
                active
                  ? "bg-white/[0.14] font-semibold text-ccr-cream shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_20px_-10px_rgba(0,0,0,0.6)] ring-1 ring-white/15"
                  : "text-ccr-cream/70 hover:bg-white/[0.07] hover:text-ccr-cream"
              }`}
            >
              {/* Repère de la rubrique ouverte : trait aux couleurs du logo. */}
              {active ? <span aria-hidden="true" className="absolute -left-3 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-full bg-gradient-to-b from-ccr-gold-light via-ccr-orange to-ccr-magenta md:-left-2" /> : null}
              <Icon name={item.icon} className={`h-5 w-5 shrink-0 md:h-[18px] md:w-[18px] ${active ? "text-ccr-gold-light" : "text-ccr-cream/55 transition-colors group-hover:text-ccr-gold-light"}`} />
              <span className={`flex-1 truncate ${collapsed ? "md:hidden" : ""}`}>{item.label}</span>
              {item.count ? (
                collapsed ? (
                  <>
                    <span className="ml-auto inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-gradient-to-br from-ccr-pink to-ccr-magenta px-2 text-xs font-black text-white md:hidden">{item.count}</span>
                    <span aria-hidden="true" className="absolute right-1.5 top-1.5 hidden h-2.5 w-2.5 rounded-full bg-ccr-magenta ring-2 ring-ccr-ink md:block" />
                  </>
                ) : (
                  <span className="ml-auto inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-gradient-to-br from-ccr-pink to-ccr-magenta px-2 text-xs font-black text-white shadow-lg shadow-ccr-magenta/25">
                    {item.count}
                  </span>
                )
              ) : null}
            </Link>
          </div>
        );
      })}
      {collapsed && tip ? (
        <span
          role="tooltip"
          style={{ top: tip.top, left: tip.left }}
          className="glass-dark pointer-events-none fixed z-[70] hidden -translate-y-1/2 animate-[ccr-toast_.18s_ease-out] items-center gap-2 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold text-ccr-cream md:flex"
        >
          {tip.label}
          {tip.count ? <span className="rounded-full bg-ccr-magenta px-1.5 text-[10px] font-black text-white">{tip.count}</span> : null}
        </span>
      ) : null}
    </nav>
  );
}
