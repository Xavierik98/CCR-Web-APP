"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect } from "react";

// Un formulaire envoyé ne repart pas tant que la réponse n'est pas arrivée :
// un double appui ne crée ni deux fiches ni deux tâches.
const RELEASE_MS = 6000;

export function SubmitGuard() {
  const pathname = usePathname();
  const params = useSearchParams();

  useEffect(() => {
    const busy = new Set<HTMLFormElement>();
    const free = (form: HTMLFormElement) => {
      busy.delete(form);
      form.removeAttribute("data-busy");
    };
    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement;
      if (busy.has(form)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        return;
      }
      busy.add(form);
      form.setAttribute("data-busy", "");
      setTimeout(() => free(form), RELEASE_MS);
    };
    window.addEventListener("submit", onSubmit, true);
    return () => {
      window.removeEventListener("submit", onSubmit, true);
      busy.forEach(free);
    };
    // Nouvelle page ou nouvelle réponse : tout est de nouveau disponible.
  }, [pathname, params]);

  return null;
}
