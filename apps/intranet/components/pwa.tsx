"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { InstallButton, isStandalone, useInstall } from "./install";

const LATER_KEY = "ccr-installer-plus-tard";
const later = {
  get() {
    try {
      return Number(localStorage.getItem(LATER_KEY) ?? 0);
    } catch {
      return 0;
    }
  },
  set() {
    try {
      localStorage.setItem(LATER_KEY, String(Date.now()));
    } catch {}
  },
};

// Enregistre le service worker (application installable, notifications,
// page hors connexion) et propose d'installer l'application sur l'écran
// d'accueil : bouton natif sur Android et ordinateur, marche à suivre sur
// iPhone (Partager, puis « Sur l'écran d'accueil »).
export function Pwa({ offerInstall = false }: { offerInstall?: boolean }) {
  const { event } = useInstall();
  const [ios, setIos] = useState(false);
  const [hidden, setHidden] = useState(true);
  const [ready, setReady] = useState(false);
  const pathname = usePathname();

  // Proposé sur le tableau de bord seulement, après quelques secondes : ne
  // recouvre pas un formulaire ni la proposition Face ID.
  useEffect(() => {
    const t = setTimeout(() => setReady(true), 12000);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }
    if (!offerInstall || isStandalone()) return;
    // On repropose au plus une fois par semaine.
    if (Date.now() - later.get() < 7 * 86400000) return;
    setIos(/iPhone|iPad|iPod/.test(navigator.userAgent));
    setHidden(false);
  }, [offerInstall]);

  if (hidden || !ready || pathname !== "/tableau-de-bord" || (!event && !ios)) return null;

  const close = () => {
    later.set();
    setHidden(true);
  };

  return (
    <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] z-[55] mx-auto max-w-md animate-[ccr-toast_.4s_ease-out] md:bottom-6 md:left-auto md:right-6 print:hidden">
      <div className="glass-dark flex items-center gap-3 rounded-3xl p-3.5 text-ccr-cream">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" className="h-11 w-11 shrink-0 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">Installer l&rsquo;application CCR</p>
          <p className="text-xs text-ccr-cream/70">Accès direct depuis l&rsquo;écran d&rsquo;accueil, en plein écran, avec les alertes.</p>
        </div>
        <InstallButton label={ios ? "Comment ?" : "Installer"} icon={false} className="shrink-0 rounded-2xl bg-gradient-to-r from-ccr-gold to-ccr-gold-light px-3.5 py-2 text-sm font-bold text-ccr-ink" />
        <button type="button" onClick={close} aria-label="Plus tard" className="shrink-0 rounded-full p-1.5 text-ccr-cream/60 hover:bg-white/10 hover:text-ccr-cream">
          ×
        </button>
      </div>
    </div>
  );
}
