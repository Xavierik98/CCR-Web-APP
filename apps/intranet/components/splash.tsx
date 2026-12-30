"use client";

import { useEffect, useState } from "react";

// Écran d'ouverture : le logo CCR apparaît au centre d'un anneau aux
// couleurs des quatre personnages, puis s'efface.
export function Splash({ label = "Bienvenue" }: { label?: string }) {
  return (
    <div className="ccr-splash fixed inset-0 z-[80] flex flex-col items-center justify-center bg-ccr-ink text-ccr-cream" role="status" aria-label={label}>
      <span aria-hidden="true" className="ccr-auth-halo left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 bg-ccr-magenta/25" />
      <div className="relative flex h-36 w-36 items-center justify-center">
        <svg viewBox="0 0 120 120" className="ccr-splash-ring absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="ccr-splash-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#4FB9ED" />
              <stop offset="35%" stopColor="#4174B6" />
              <stop offset="60%" stopColor="#DA2979" />
              <stop offset="85%" stopColor="#F2C94D" />
              <stop offset="100%" stopColor="#EF8F34" />
            </linearGradient>
          </defs>
          <circle cx="60" cy="60" r="54" fill="none" stroke="url(#ccr-splash-grad)" strokeWidth="4" strokeLinecap="round" strokeDasharray="250 90" />
        </svg>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-ccr-famille.png" alt="" className="ccr-splash-logo h-20 w-auto" />
      </div>
      <p className="ccr-rise mt-6 font-display text-2xl font-black [animation-delay:.25s]">{label}</p>
      <p className="ccr-rise mt-1 text-xs font-semibold uppercase tracking-[0.25em] text-ccr-gold-light/80 [animation-delay:.35s]">CCR Famille</p>
    </div>
  );
}

export const WELCOME_COOKIE = "ccr_accueil";

// Juste après la connexion (par mot de passe ou Face ID), une seule fois.
export function WelcomeSplash({ name }: { name: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!document.cookie.split("; ").some((c) => c === `${WELCOME_COOKIE}=1`)) return;
    document.cookie = `${WELCOME_COOKIE}=; path=/; max-age=0`;
    setShow(true);
    const t = setTimeout(() => setShow(false), 1500);
    return () => clearTimeout(t);
  }, []);
  return show ? <Splash label={`Bonjour ${name}`} /> : null;
}
