import type { IconName } from "@/components/icons";

export type NavItem = { href: string; label: string; icon: IconName; count?: number; group?: string };

// Apparence du menu, choisie par chacun et gardée sur l'appareil.
export const MENU_STYLES = ["lateral", "rail", "haut"] as const;
export type MenuStyle = (typeof MENU_STYLES)[number];
export type MenuTone = "sombre" | "clair";
export const STYLE_COOKIE = "ccr-menu-style";
export const TONE_COOKIE = "ccr-menu-teinte";
export const MENU_COOKIE = "ccr-menu";

export const readStyle = (v?: string): MenuStyle => MENU_STYLES.find((s) => s === v) ?? "lateral";
export const readTone = (v?: string): MenuTone => (v === "clair" ? "clair" : "sombre");

// La rubrique la plus précise l'emporte (Connexions plutôt qu'Accès et rôles).
export function activeHref(items: NavItem[], pathname: string) {
  const within = items.filter((i) => pathname === i.href || pathname.startsWith(`${i.href}/`)).sort((a, b) => b.href.length - a.href.length)[0];
  return (within ?? items.find((i) => i.href.split("/")[1] === pathname.split("/")[1]))?.href;
}

export function navGroups(items: NavItem[]) {
  const groups: { name: string; items: NavItem[] }[] = [];
  for (const item of items) {
    const g = groups.find((x) => x.name === (item.group ?? ""));
    if (g) g.items.push(item);
    else groups.push({ name: item.group ?? "", items: [item] });
  }
  return groups;
}
