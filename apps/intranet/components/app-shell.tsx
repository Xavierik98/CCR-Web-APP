"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { MENU_COOKIE, STYLE_COOKIE, TONE_COOKIE, type MenuStyle, type MenuTone, type NavItem } from "@/lib/menu";
import { AppSidebar } from "./app-sidebar";
import { CommandPalette } from "./command-palette";
import { NotificationBell } from "./live-notifications";
import { MenuPicker } from "./menu-picker";
import { MobileHeader } from "./mobile-header";
import { MobileTabs } from "./mobile-tabs";
import type { Person } from "./nav-parts";
import { NavRail } from "./nav-rail";
import { NavTop } from "./nav-top";
import { TopBar } from "./top-bar";

const keep = (name: string, value: string) => {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
};

// Coquille de l'intranet : le menu choisi par la personne autour de la page.
export function AppShell({
  items,
  person,
  siteUrl,
  initial,
  children,
}: {
  items: NavItem[];
  person: Person;
  siteUrl: string;
  initial: { style: MenuStyle; tone: MenuTone; collapsed: boolean };
  children: ReactNode;
}) {
  const [style, setStyle] = useState(initial.style);
  const [tone, setTone] = useState(initial.tone);
  const [collapsed, setCollapsed] = useState(initial.collapsed);
  const [search, setSearch] = useState(false);
  const pathname = usePathname();

  useEffect(() => setSearch(false), [pathname]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const open = () => setSearch(true);
  const picker = (dark: boolean) => (
    <MenuPicker
      dark={dark}
      style={style}
      tone={tone}
      onStyle={(s) => { setStyle(s); keep(STYLE_COOKIE, s); }}
      onTone={(t) => { setTone(t); keep(TONE_COOKIE, t); }}
    />
  );
  const top = style === "haut";

  return (
    <div className={`relative min-h-screen menu-${tone} ${top ? "" : "md:flex"}`}>
      <MobileHeader items={items} {...person} siteUrl={siteUrl} onSearch={open} />
      {style === "lateral" ? (
        <AppSidebar
          items={items}
          {...person}
          onSearch={open}
          collapsed={collapsed}
          onCollapse={(c) => { setCollapsed(c); keep(MENU_COOKIE, c ? "reduit" : "ouvert"); }}
        />
      ) : style === "rail" ? (
        <NavRail items={items} person={person} onSearch={open} siteUrl={siteUrl} />
      ) : (
        <NavTop items={items} person={person} siteUrl={siteUrl} onSearch={open} tools={<><NotificationBell nav />{picker(true)}</>} />
      )}
      <main className={`relative z-[1] min-w-0 flex-1 px-4 pb-28 pt-4 md:py-6 print:p-0 ${top ? "md:mx-auto md:max-w-[1500px] md:px-8" : style === "rail" ? "md:pl-2 md:pr-8" : "md:px-8"}`}>
        <TopBar siteUrl={siteUrl} tools={top ? null : <><NotificationBell />{picker(false)}</>} />
        {children}
      </main>
      <MobileTabs items={items} onSearch={open} />
      {search ? <CommandPalette items={items} onClose={() => setSearch(false)} /> : null}
    </div>
  );
}
