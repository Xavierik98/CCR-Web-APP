"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { activeHref, navGroups, type NavItem } from "@/lib/menu";
import { Icon, type IconName } from "./icons";
import { Avatar, Badge, Pop, Profile, SubMenu, total, type Person } from "./nav-parts";

const GROUP_ICONS: Record<string, IconName> = { Communauté: "heart", Gestion: "inbox", "Mon compte": "shield" };
const ICON = "group relative flex h-11 w-11 items-center justify-center rounded-full transition-all duration-300 hover:bg-[rgb(var(--nav)/0.12)]";
const ON = "bg-gradient-to-br from-ccr-gold-light to-ccr-orange text-ccr-ink shadow-lg shadow-ccr-orange/30 hover:from-ccr-gold-light";

// Menu « Rail » : une fine colonne d'icônes qui flotte au milieu de l'écran.
// L'essentiel est direct, les autres rubriques s'ouvrent sur le côté.
export function NavRail({ items, person, onSearch, siteUrl }: { items: NavItem[]; person: Person; onSearch: () => void; siteUrl: string }) {
  const active = activeHref(items, usePathname());
  const [first, ...others] = navGroups(items);
  return (
    <aside className="relative z-30 hidden w-[92px] shrink-0 print:hidden md:sticky md:top-0 md:flex md:h-screen md:flex-col md:items-center md:justify-center md:gap-3">
      <Link href="/tableau-de-bord" aria-label="CCR Casablanca, retour au tableau de bord" className="nav-panel flex h-14 w-14 items-center justify-center rounded-full !bg-none !bg-ccr-ink">
        <Image src="/logo-ccr-famille.png" alt="" width={20} height={36} className="h-8 w-auto" />
      </Link>
      <nav aria-label="Rubriques" className="nav-panel flex flex-col items-center gap-1 rounded-full p-1.5">
        <button type="button" onClick={onSearch} aria-label="Rechercher" className={ICON}>
          <Icon name="search" className="h-5 w-5" />
          <Tip>Rechercher</Tip>
        </button>
        {first?.items.map((i) => (
          <Link key={i.href} href={i.href} aria-label={i.label} aria-current={i.href === active ? "page" : undefined} className={`${ICON} ${i.href === active ? ON : ""}`}>
            <Icon name={i.icon} className="h-5 w-5" />
            <Badge n={i.count} className="absolute -right-1 -top-0.5" />
            <Tip>{i.label}</Tip>
          </Link>
        ))}
        <span aria-hidden="true" className="my-1 h-px w-6 bg-[rgb(var(--nav)/0.2)]" />
        {others.map((g) => (
          <Pop
            key={g.name}
            label={g.name}
            triggerClass={`${ICON} ${g.items.some((i) => i.href === active) ? ON : ""}`}
            panelClass="left-full top-1/2 ml-4 max-h-[80vh] w-72 -translate-y-1/2 overflow-y-auto"
            trigger={
              <>
                <Icon name={GROUP_ICONS[g.name] ?? "layers"} className="h-5 w-5" />
                <Badge n={total(g.items)} className="absolute -right-1 -top-0.5" />
                <Tip>{g.name}</Tip>
              </>
            }
          >
            {(close) => <SubMenu title={g.name} items={g.items} active={active} onNavigate={close} />}
          </Pop>
        ))}
      </nav>
      <Pop label="Mon profil" triggerClass="nav-panel flex h-14 w-14 items-center justify-center rounded-full" panelClass="bottom-0 left-full ml-4 w-64" trigger={<Avatar initials={person.initials} />}>
        {() => <Profile person={person} siteUrl={siteUrl} />}
      </Pop>
    </aside>
  );
}

function Tip({ children }: { children: string }) {
  return (
    <span aria-hidden="true" className="nav-panel pointer-events-none absolute left-full ml-4 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 group-aria-expanded:hidden">
      {children}
    </span>
  );
}
