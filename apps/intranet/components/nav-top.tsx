"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { activeHref, navGroups, type NavItem } from "@/lib/menu";
import { Icon } from "./icons";
import { Avatar, Badge, Pop, Profile, SubMenu, total, type Person } from "./nav-parts";

const PILL = "relative z-10 flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-semibold transition-colors lg:px-4";
const ON = "bg-gradient-to-r from-ccr-gold-light to-ccr-orange text-ccr-ink";
const OFF = "text-[rgb(var(--nav)/0.8)] hover:text-[rgb(var(--nav))]";
const DIRECT = 3;

// Menu « Barre haute » : des pastilles au centre, le reste en menus
// déroulants. Toute la largeur de la page reste au contenu.
export function NavTop({ items, person, onSearch, tools, siteUrl }: { items: NavItem[]; person: Person; onSearch: () => void; tools: React.ReactNode; siteUrl: string }) {
  const active = activeHref(items, usePathname());
  const [first, ...others] = navGroups(items);
  const direct = first?.items.slice(0, DIRECT) ?? [];
  const menus = [...(first && first.items.length > DIRECT ? [{ name: "Suivre", items: first.items.slice(DIRECT) }] : []), ...others.filter((g) => g.name !== "Mon compte")];
  const bar = useRef<HTMLElement>(null);
  const [glide, setGlide] = useState<{ left: number; width: number } | null>(null);
  const follow = (e: React.MouseEvent<HTMLElement>) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-pill]");
    if (!el || !bar.current) return;
    const [a, b] = [el.getBoundingClientRect(), bar.current.getBoundingClientRect()];
    setGlide({ left: a.left - b.left - 1, width: a.width });
  };

  return (
    <header className="sticky top-0 z-30 hidden px-4 pt-3 print:hidden md:block md:px-6">
      <div className="nav-panel flex items-center gap-3 rounded-full py-2 pl-3 pr-2">
        <Link href="/tableau-de-bord" aria-label="CCR Casablanca, retour au tableau de bord" className="flex shrink-0 items-center gap-2 pl-1">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ccr-ink"><Image src="/logo-ccr-famille.png" alt="" width={20} height={36} className="h-7 w-auto" /></span>
          <span className="hidden font-display text-sm font-bold leading-tight xl:block">CCR<br />Casablanca</span>
        </Link>
        <nav ref={bar} aria-label="Rubriques" onMouseOver={follow} onMouseLeave={() => setGlide(null)} className="relative mx-auto flex items-center gap-0.5 rounded-full bg-[rgb(var(--nav)/0.07)] p-1">
          <span
            aria-hidden="true"
            style={{ transform: `translateX(${glide?.left ?? 0}px)`, width: glide?.width ?? 0, opacity: glide ? 1 : 0 }}
            className="pointer-events-none absolute inset-y-1 left-0 rounded-full bg-[rgb(var(--nav)/0.12)] transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />
          {direct.map((i) => (
            <Link key={i.href} data-pill href={i.href} aria-current={i.href === active ? "page" : undefined} className={`${PILL} ${i.href === active ? ON : OFF}`}>
              {i.href === "/tableau-de-bord" ? <><Icon name="home" className="h-4 w-4 lg:hidden" /><span className="sr-only lg:not-sr-only">{i.label}</span></> : i.label}
              <Badge n={i.count} />
            </Link>
          ))}
          {menus.map((g) => {
            const on = g.items.some((i) => i.href === active);
            return (
              <div key={g.name} data-pill className="rounded-full">
                <Pop
                  label={g.name}
                  triggerClass={`${PILL} ${on ? ON : OFF}`}
                  panelClass="left-1/2 top-full mt-3 max-h-[75vh] w-72 -translate-x-1/2 overflow-y-auto"
                  trigger={
                    <>
                      {g.name}
                      <Badge n={total(g.items)} />
                      <Icon name="chevron" className="h-3.5 w-3.5 opacity-70" />
                    </>
                  }
                >
                  {(close) => <SubMenu title={g.name} items={g.items} active={active} onNavigate={close} />}
                </Pop>
              </div>
            );
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={onSearch} aria-label="Rechercher" className="flex h-10 w-10 items-center justify-center rounded-full bg-[rgb(var(--nav)/0.08)] hover:bg-[rgb(var(--nav)/0.15)]">
            <Icon name="search" className="h-5 w-5" />
          </button>
          {tools}
          <Pop label="Mon profil" triggerClass="flex rounded-full" panelClass="right-0 top-full mt-3 w-64" trigger={<Avatar initials={person.initials} />}>
            {() => <Profile person={person} siteUrl={siteUrl} />}
          </Pop>
        </div>
      </div>
    </header>
  );
}
