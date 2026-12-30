"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./icons";

export type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
declare global {
  interface Window {
    ccrInstall?: InstallEvent | null;
  }
}

export const isStandalone = () => window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

// L'annonce du navigateur, dès qu'elle est là.
export function useInstall() {
  const [event, setEvent] = useState<InstallEvent | null>(null);
  useEffect(() => {
    const read = () => setEvent(window.ccrInstall ?? null);
    read();
    window.addEventListener("ccr-install", read);
    return () => window.removeEventListener("ccr-install", read);
  }, []);
  // La fenêtre d'installation ne s'ouvre qu'une fois par annonce.
  const install = async () => {
    const e = window.ccrInstall;
    if (!e) return false;
    window.ccrInstall = null;
    setEvent(null);
    try {
      await e.prompt();
      await e.userChoice;
      return true;
    } catch {
      return false;
    }
  };
  return { event, install };
}

type Kind = "ios-safari" | "ios-autre" | "integre-android" | "integre-ios" | "samsung" | "android" | "ordinateur";

export function browserKind(ua: string, touchPoints = 0): Kind {
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1);
  // Navigateur intégré à WhatsApp, Facebook, Instagram… : il ne sait pas installer.
  const inside = /FBAN|FBAV|Instagram|WhatsApp|Line\/|Snapchat|TikTok|; wv\)/.test(ua) || (ios && !/Safari\//.test(ua));
  if (inside) return ios ? "integre-ios" : "integre-android";
  if (ios) return /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua) ? "ios-autre" : "ios-safari";
  if (/SamsungBrowser/.test(ua)) return "samsung";
  return /Android/.test(ua) ? "android" : "ordinateur";
}

const Share = () => (
  <svg viewBox="0 0 24 24" className="mx-0.5 inline h-5 w-5 align-[-4px] text-ccr-blue" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Partager" role="img">
    <path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2" />
  </svg>
);

const STEPS: Record<Kind, React.ReactNode[]> = {
  "ios-safari": [<>Touchez <Share /> <b>Partager</b>, en bas de Safari (ou dans le menu <b>•••</b>).</>, <>Faites défiler, puis touchez <b>Sur l&rsquo;écran d&rsquo;accueil</b>.</>, <>Touchez <b>Ajouter</b>. L&rsquo;icône CCR apparaît parmi vos applications.</>],
  "ios-autre": [<>Touchez <Share /> <b>Partager</b>, en haut, dans la barre d&rsquo;adresse.</>, <>Touchez <b>Sur l&rsquo;écran d&rsquo;accueil</b>. S&rsquo;il n&rsquo;y est pas, ouvrez cette page dans Safari.</>, <>Touchez <b>Ajouter</b>.</>],
  "integre-ios": [<>Cette page est ouverte dans une autre application, qui ne peut pas installer.</>, <>Copiez l&rsquo;adresse ci-dessous et ouvrez-la dans <b>Safari</b>.</>, <>Puis <Share /> <b>Partager</b> et <b>Sur l&rsquo;écran d&rsquo;accueil</b>.</>],
  "integre-android": [<>Cette page est ouverte dans une autre application, qui ne peut pas installer.</>, <>Touchez <b>Ouvrir dans Chrome</b> ci-dessous.</>, <>Dans Chrome, touchez de nouveau <b>Installer l&rsquo;application</b>.</>],
  samsung: [<>Touchez le menu <b>☰</b>, en bas à droite.</>, <>Touchez <b>Ajouter la page à</b>, puis <b>Écran d&rsquo;accueil</b>.</>, <>Validez avec <b>Ajouter</b>.</>],
  android: [<>Touchez le menu <b>⋮</b>, en haut à droite.</>, <>Touchez <b>Ajouter à l&rsquo;écran d&rsquo;accueil</b> ou <b>Installer l&rsquo;application</b>.</>, <>Validez. Si l&rsquo;application est déjà installée, cherchez l&rsquo;icône CCR dans vos applications.</>],
  ordinateur: [<>Dans Chrome ou Edge, cliquez sur l&rsquo;icône d&rsquo;installation, à droite de la barre d&rsquo;adresse.</>, <>Validez avec <b>Installer</b>. L&rsquo;application s&rsquo;ouvre dans sa propre fenêtre.</>],
};

// Bouton « Installer l'application » : installation directe quand le
// navigateur le permet, sinon la marche à suivre pour ce téléphone précis.
// Invisible quand l'application est déjà ouverte depuis l'écran d'accueil.
export function InstallButton({ className, label = "Installer l'application", icon = true }: { className: string; label?: string; icon?: boolean }) {
  const { install } = useInstall();
  const [shown, setShown] = useState(false);
  const [kind, setKind] = useState<Kind | null>(null);
  const [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => setShown(!isStandalone()), []);
  useEffect(() => {
    if (kind) dialog.current?.showModal();
  }, [kind]);
  if (!shown) return null;

  const click = async () => {
    if (await install()) return;
    setKind(browserKind(navigator.userAgent, navigator.maxTouchPoints));
  };
  const address = typeof window === "undefined" ? "" : `${window.location.origin}/login`;

  return (
    <>
      <button type="button" onClick={click} className={className}>
        {icon ? <Icon name="plus" className="h-4 w-4 shrink-0" /> : null}
        {label}
      </button>
      {kind
        ? createPortal(
            <dialog
              ref={dialog}
              aria-label="Installer l'application CCR"
              onClose={() => setKind(null)}
              onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
              className="ccr-sheet m-auto mb-3 max-h-[90dvh] w-[calc(100vw-1.5rem)] max-w-md overflow-y-auto rounded-[2rem] bg-[#fff] p-0 text-left text-ccr-ink shadow-2xl backdrop:bg-ccr-ink/60 sm:mb-auto"
            >
              <span aria-hidden="true" className="block h-1.5 bg-ccr-spectrum" />
              <div className="p-6">
                <div className="flex items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/icons/icon-192.png" alt="" className="h-14 w-14 rounded-2xl ring-1 ring-ccr-ink/10" />
                  <h2 className="font-display text-2xl font-black leading-tight">L&rsquo;application CCR sur votre écran</h2>
                </div>
                <ol className="mt-5 space-y-4">
                  {STEPS[kind].map((s, i) => (
                    <li key={i} className="flex gap-3 text-base leading-relaxed">
                      <span aria-hidden="true" className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-black ${["bg-ccr-gold text-ccr-ink", "bg-ccr-magenta text-white", "bg-ccr-blue text-white"][i]}`}>{i + 1}</span>
                      <span className="min-w-0 pt-0.5">{s}</span>
                    </li>
                  ))}
                </ol>
                {kind === "integre-android" ? (
                  <a href={`intent://${address.replace(/^https?:\/\//, "")}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(address)};end`} className="mt-6 block rounded-full bg-ccr-blue px-5 py-3.5 text-center text-sm font-bold text-white">Ouvrir dans Chrome</a>
                ) : null}
                {kind === "integre-ios" || kind === "ios-autre" ? (
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(address).then(() => setCopied(true), () => {})}
                    className="mt-6 block w-full rounded-full bg-ccr-blue px-5 py-3.5 text-center text-sm font-bold text-white"
                  >
                    {copied ? "Adresse copiée" : "Copier l'adresse"}
                  </button>
                ) : null}
                <button type="button" onClick={() => dialog.current?.close()} className="mt-3 block w-full rounded-full px-5 py-3 text-center text-sm font-bold ring-1 ring-ccr-ink/15 hover:bg-ccr-ink/5">J&rsquo;ai compris</button>
              </div>
            </dialog>,
            document.body,
          )
        : null}
    </>
  );
}
