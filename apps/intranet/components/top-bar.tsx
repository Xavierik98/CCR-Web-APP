"use client";

import { usePathname, useRouter } from "next/navigation";
import { Icon } from "./icons";

// Barre en haut de chaque page : retour à la page précédente (sauf sur le
// tableau de bord), puis, avec un menu sur le côté, notifications, choix du
// menu et accès au site public (la barre haute les contient déjà).
export function TopBar({ siteUrl, tools }: { siteUrl: string; tools: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const home = pathname === "/tableau-de-bord";

  return (
    <div className={`mb-4 items-center justify-between gap-3 print:hidden md:mb-6 ${home ? (tools ? "hidden md:flex" : "hidden") : "flex"}`}>
      {home ? (
        <span />
      ) : (
        <button
          type="button"
          onClick={() => (window.history.length > 1 ? router.back() : router.push("/tableau-de-bord"))}
          className="glass-card inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-ccr-ink/80 md:px-4 md:py-2 md:text-sm transition-colors hover:border-ccr-ink/40 hover:text-ccr-ink"
        >
          <Icon name="arrow" className="h-4 w-4 rotate-180" />
          Retour
        </button>
      )}
      <div className={`hidden items-center gap-3 ${tools ? "md:flex" : ""}`}>
      {tools}
      <a
        href={siteUrl}
        target="_blank"
        rel="noreferrer"
        className="inline-flex items-center gap-1.5 rounded-full bg-ccr-ink px-4 py-2 text-sm font-semibold text-ccr-cream transition-colors hover:bg-ccr-ink/85"
      >
        Voir le site web
        <Icon name="arrow" className="h-4 w-4 -rotate-45" />
      </a>
      </div>
    </div>
  );
}
