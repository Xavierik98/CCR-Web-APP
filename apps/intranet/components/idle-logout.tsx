"use client";

import { useEffect } from "react";
import { signOutInactive } from "@/app/(auth)/login/actions";

const IDLE_MS = 15 * 60 * 1000;
const PING_MS = 5 * 60 * 1000;
const EVENTS = ["pointerdown", "keydown", "scroll", "touchstart"] as const;

// Ferme la session quand l'écran reste ouvert sans aucune action, même si
// aucune page n'est rechargée (le middleware ne voit que les requêtes).
export function IdleLogout() {
  useEffect(() => {
    let timer = setTimeout(() => signOutInactive(), IDLE_MS);
    let lastPing = Date.now();
    const reset = () => {
      if (Date.now() - lastPing > PING_MS) {
        lastPing = Date.now();
        fetch("/api/ping", { cache: "no-store" }).catch(() => {});
      }
      clearTimeout(timer);
      timer = setTimeout(() => signOutInactive(), IDLE_MS);
    };
    for (const e of EVENTS) window.addEventListener(e, reset, { passive: true });
    return () => {
      clearTimeout(timer);
      for (const e of EVENTS) window.removeEventListener(e, reset);
    };
  }, []);
  return null;
}
