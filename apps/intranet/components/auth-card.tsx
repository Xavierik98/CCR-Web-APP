import Image from "next/image";
import type { ReactNode } from "react";

const PUBLIC_SITE_URL = process.env.NEXT_PUBLIC_PUBLIC_SITE_URL ?? "https://ccr-famille-public.vercel.app";

export const authInput =
  "auth-input mt-1.5 w-full rounded-2xl border border-white/15 bg-white/[0.07] px-4 py-3 text-base text-ccr-cream placeholder:text-ccr-cream/35 outline-none backdrop-blur-md transition-[border-color,box-shadow,background-color] duration-200 focus:border-ccr-gold-light/70 focus:bg-white/[0.1] focus:ring-4 focus:ring-ccr-gold/20 md:text-sm";
export const authButton =
  "relative w-full overflow-hidden rounded-2xl bg-gradient-to-r from-ccr-gold via-ccr-gold-light to-ccr-gold px-6 py-3.5 text-sm font-bold text-ccr-ink shadow-[0_10px_30px_-10px_rgba(242,201,77,0.7)] transition-[transform,box-shadow] duration-200 hover:shadow-[0_14px_36px_-10px_rgba(242,201,77,0.85)] active:scale-[0.98] disabled:opacity-70";
export const authLabel = "text-sm font-semibold text-ccr-cream/85";

// Cadre commun des pages de connexion : fond sombre où dérivent les halos
// des quatre personnages du logo, carte de verre dépoli au centre.
export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <main className="relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden bg-ccr-ink px-5 pb-10 pt-[calc(env(safe-area-inset-top)+5rem)] sm:pt-10">
      <span aria-hidden="true" className="ccr-auth-halo -left-24 top-[12%] -z-10 h-80 w-80 bg-ccr-sky/45" />
      <span aria-hidden="true" className="ccr-auth-halo -right-24 top-0 -z-10 h-96 w-96 bg-ccr-magenta/35 [animation-delay:-6s]" />
      <span aria-hidden="true" className="ccr-auth-halo bottom-[-6rem] left-1/4 -z-10 h-80 w-[28rem] bg-ccr-gold/30 [animation-delay:-11s]" />
      <span aria-hidden="true" className="ccr-auth-halo bottom-10 right-[8%] -z-10 h-56 w-56 bg-ccr-orange/25 [animation-delay:-3s]" />
      {/* Grain léger : évite l'effet « dégradé numérique » trop lisse. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-[0.06] [background-image:radial-gradient(rgba(250,249,246,.7)_1px,transparent_1px)] [background-size:3px_3px]" />

      <a href={PUBLIC_SITE_URL} className="absolute left-5 top-[calc(env(safe-area-inset-top)+1.25rem)] inline-flex items-center gap-2 rounded-full bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-ccr-cream/75 ring-1 ring-white/10 backdrop-blur-md transition-colors hover:text-ccr-cream">
        <span aria-hidden="true">&larr;</span> Retour au site
      </a>

      <div className="ccr-rise glass-dark relative w-full max-w-[400px] overflow-hidden rounded-[30px] p-7 text-ccr-cream sm:p-8">
        <span aria-hidden="true" className="absolute inset-x-8 top-0 h-[3px] rounded-b-full bg-ccr-spectrum" />
        <span aria-hidden="true" className="ccr-sidebar-glow opacity-60" />
        <div className="relative">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/[0.08] ring-1 ring-white/10">
              <Image src="/logo-ccr-famille.png" alt="CCR Famille" width={22} height={40} className="h-9 w-auto object-contain" priority />
            </span>
            <span>
              <span className="block text-[11px] font-bold uppercase tracking-[0.22em] text-ccr-gold-light/85">CCR Famille</span>
              <span className="block text-xs text-ccr-cream/55">Espace de gestion</span>
            </span>
          </div>
          <h1 className="mt-6 font-display text-[1.7rem] font-black leading-tight">{title}</h1>
          {subtitle ? <p className="mt-1.5 text-sm leading-relaxed text-ccr-cream/65">{subtitle}</p> : null}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </main>
  );
}

export function AuthNotice({ children, tone = "gold" }: { children: ReactNode; tone?: "gold" | "magenta" }) {
  return (
    <p className={`mb-4 rounded-2xl px-3.5 py-3 text-sm leading-relaxed ring-1 ${tone === "gold" ? "bg-ccr-gold/[0.12] text-ccr-gold-light ring-ccr-gold/25" : "bg-ccr-magenta/[0.14] text-ccr-pink ring-ccr-magenta/30"}`}>
      {children}
    </p>
  );
}
