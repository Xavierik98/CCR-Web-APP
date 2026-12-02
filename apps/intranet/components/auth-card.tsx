import Image from "next/image";
import type { ReactNode } from "react";

const PUBLIC_SITE_URL = process.env.NEXT_PUBLIC_PUBLIC_SITE_URL ?? "https://ccr-famille-public.vercel.app";

export const authInput =
  "mt-1 w-full rounded-2xl border border-white/40 bg-white/70 backdrop-blur-md px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:border-ccr-gold focus:ring-2 focus:ring-ccr-gold/40 focus:bg-white/90 shadow-sm hover:shadow-md";
export const authButton =
  "w-full rounded-full bg-ccr-gold px-6 py-3 text-sm font-semibold text-ccr-ink transition-all duration-200 hover:bg-ccr-gold-light shadow-sm hover:shadow-md active:scale-95";

// Cadre commun des pages de connexion.
export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <main className="relative isolate flex min-h-screen items-center justify-center overflow-hidden bg-ccr-ink px-6 py-12">
      {/* Halo aux couleurs des quatre personnages du logo. */}
      <span aria-hidden="true" className="absolute -left-24 top-1/4 -z-10 h-72 w-72 rounded-full bg-ccr-sky/25 blur-3xl" />
      <span aria-hidden="true" className="absolute -right-20 top-10 -z-10 h-80 w-80 rounded-full bg-ccr-magenta/20 blur-3xl" />
      <span aria-hidden="true" className="absolute bottom-0 left-1/3 -z-10 h-72 w-96 rounded-full bg-ccr-gold/20 blur-3xl" />
      <a href={PUBLIC_SITE_URL} className="absolute left-6 top-6 inline-flex items-center gap-2 text-sm font-semibold text-ccr-cream/70 transition-colors hover:text-ccr-cream">
        <span aria-hidden="true">&larr;</span> Retour au site
      </a>
      <div className="relative w-full max-w-sm overflow-hidden rounded-2xl bg-ccr-cream p-8 shadow-2xl">
        <span aria-hidden="true" className="absolute inset-x-0 top-0 h-1.5 bg-ccr-spectrum" />
        <div className="flex flex-col items-center text-center">
          <Image src="/logo-ccr-famille.png" alt="CCR Famille" width={72} height={128} className="h-16 w-auto object-contain" priority />
          <h1 className="mt-4 font-display text-2xl font-black text-ccr-ink">{title}</h1>
          {subtitle ? <p className="mt-1 text-sm text-ccr-ink/60">{subtitle}</p> : null}
        </div>
        <div className="mt-7">{children}</div>
      </div>
    </main>
  );
}

export function AuthNotice({ children, tone = "gold" }: { children: ReactNode; tone?: "gold" | "magenta" }) {
  return <p className={`mb-4 rounded-lg p-3 text-sm ${tone === "gold" ? "bg-ccr-gold/15 text-ccr-ink" : "bg-ccr-magenta/10 text-ccr-magenta"}`}>{children}</p>;
}
