"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Lien du menu : la page ouverte est soulignée aux couleurs du logo.
export function NavLink({ href, className = "", children }: { href: string; className?: string; children: React.ReactNode }) {
  const active = usePathname().startsWith(href);
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={`relative py-1 transition-colors hover:text-ccr-magenta ${active ? "font-semibold after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[2px] after:rounded-full after:bg-ccr-spectrum" : ""} ${className}`}>
      {children}
    </Link>
  );
}
