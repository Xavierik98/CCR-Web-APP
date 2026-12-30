"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { activeHref, type NavItem } from "@/lib/menu";
import { Icon } from "./icons";

const COUNT = "inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-gradient-to-br from-ccr-pink to-ccr-magenta px-2 text-xs font-black text-white";

// Liste verticale des rubriques, rangée par groupes : colonne de gauche sur
// ordinateur (dépliée ou repliée en icônes), menu latéral sur téléphone. Une
// lumière glisse d'une rubrique à l'autre au survol.
export function SidebarNav({ items, onNavigate, collapsed = false }: { items: NavItem[]; onNavigate?: () => void; collapsed?: boolean }) {
  const active = activeHref(items, usePathname());
  const list = useRef<HTMLElement>(null);
  // Bulle d'aide de la barre repliée, placée en fixe pour ne pas être coupée
  // par le défilement de la liste.
  const [tip, setTip] = useState<{ label: string; count?: number; top: number; left: number } | null>(null);
  const [glide, setGlide] = useState<{ top: number; height: number } | null>(null);
  const enter = (item: NavItem) => (e: React.MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const nav = list.current;
    if (nav) setGlide({ top: r.top - nav.getBoundingClientRect().top + nav.scrollTop, height: r.height });
    if (collapsed) setTip({ label: item.label, count: item.count, top: r.top + r.height / 2, left: r.right + 14 });
  };
  const leave = () => {
    setTip(null);
    setGlide(null);
  };

  return (
    <nav
      ref={list}
      aria-label="Rubriques"
      onMouseLeave={leave}
      onScroll={() => setTip(null)}
      className={`relative flex flex-col gap-1 md:flex-1 md:gap-0.5 md:overflow-y-auto md:overflow-x-hidden md:pb-3 ${collapsed ? "md:items-center md:px-2" : "md:px-3"}`}
    >
      <span
        aria-hidden="true"
        style={{ transform: `translateY(${glide?.top ?? 0}px)`, height: glide?.height ?? 0, opacity: glide ? 1 : 0 }}
        className={`pointer-events-none absolute top-0 hidden rounded-2xl bg-[rgb(var(--nav)/0.08)] transition-[transform,height,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] md:block ${collapsed ? "left-1/2 -ml-[22px] w-11" : "inset-x-3"}`}
      >
        <span className="absolute left-0 top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-full bg-ccr-magenta" />
      </span>
      {items.map((item, i) => {
        const on = item.href === active;
        const header = item.group && item.group !== items[i - 1]?.group;
        return (
          <div key={item.href} className={collapsed ? "md:w-full" : undefined}>
            {header ? (
              collapsed ? (
                <span aria-hidden="true" className={`mx-auto my-2.5 hidden h-px w-8 bg-[rgb(var(--nav)/0.15)] ${i ? "md:block" : ""}`} />
              ) : (
                <p className={`px-4 pb-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-[rgb(var(--nav)/0.65)] md:px-3 ${i === 0 ? "pt-1" : "pt-4"}`}>{item.group}</p>
              )
            ) : null}
            <Link
              href={item.href}
              aria-current={on ? "page" : undefined}
              aria-label={collapsed ? item.label : undefined}
              onClick={onNavigate}
              onMouseEnter={enter(item)}
              onFocus={enter(item)}
              onBlur={leave}
              className={`group relative flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition-[background-color,color,transform] duration-200 active:scale-[0.97] md:py-2 ${
                collapsed ? "md:mx-auto md:h-11 md:w-11 md:justify-center md:px-0" : "md:px-3"
              } ${
                on
                  ? "bg-[rgb(var(--nav)/0.12)] font-semibold ring-1 ring-[rgb(var(--nav)/0.12)]"
                  : "text-[rgb(var(--nav)/0.75)] hover:text-[rgb(var(--nav))]"
              }`}
            >
              {/* Repère de la rubrique ouverte : trait aux couleurs du logo. */}
              {on ? <span aria-hidden="true" className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-full bg-gradient-to-b from-ccr-gold-light via-ccr-orange to-ccr-magenta" /> : null}
              <Icon name={item.icon} className={`h-5 w-5 shrink-0 md:h-[18px] md:w-[18px] ${on ? "text-[rgb(var(--nav-accent))]" : "text-[rgb(var(--nav)/0.65)] transition-colors group-hover:text-[rgb(var(--nav-accent))]"}`} />
              <span className={`flex-1 truncate ${collapsed ? "md:hidden" : ""}`}>{item.label}</span>
              {item.count ? (
                <>
                  <span className={`ml-auto ${COUNT} ${collapsed ? "md:hidden" : ""}`}>{item.count}</span>
                  {collapsed ? <span aria-hidden="true" className="absolute right-1.5 top-1.5 hidden h-2.5 w-2.5 rounded-full bg-ccr-magenta md:block" /> : null}
                </>
              ) : null}
            </Link>
          </div>
        );
      })}
      {collapsed && tip ? (
        <span
          role="tooltip"
          style={{ top: tip.top, left: tip.left }}
          className="nav-panel nav-pop pointer-events-none fixed z-[70] hidden items-center gap-2 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold md:flex md:-translate-y-1/2"
        >
          {tip.label}
          {tip.count ? <span className="rounded-full bg-ccr-magenta px-1.5 text-[10px] font-black text-white">{tip.count}</span> : null}
        </span>
      ) : null}
    </nav>
  );
}
