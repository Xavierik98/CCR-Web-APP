"use client";

import { useRef, useState } from "react";

type Step = { title: string; hint?: string; content: React.ReactNode };

// Une étape visible à la fois. « Continuer » vérifie les champs de l'étape
// avant de passer à la suivante ; toutes les étapes restent dans le
// formulaire, qui est envoyé en une fois à la fin.
export function FicheSteps({ steps }: { steps: Step[] }) {
  const [current, setCurrent] = useState(0);
  const panels = useRef<(HTMLDivElement | null)[]>([]);
  const last = current === steps.length - 1;

  function stepIsValid() {
    const fields = Array.from(panels.current[current]?.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>("input, select, textarea") ?? []);
    for (const field of fields) {
      if (!field.checkValidity()) {
        field.reportValidity();
        return false;
      }
    }
    return true;
  }

  function go(to: number) {
    setCurrent(to);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div
      onKeyDown={(e) => {
        // Entrée dans un champ passe à l'étape suivante au lieu d'envoyer.
        if (e.key === "Enter" && !last && (e.target as HTMLElement).tagName === "INPUT") {
          e.preventDefault();
          if (stepIsValid()) go(current + 1);
        }
      }}
    >
      <div className="mb-6">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-ccr-magenta">
            Étape {current + 1} sur {steps.length}
          </p>
          <p className="text-xs text-ccr-ink/50">{steps[current + 1] ? `Ensuite : ${steps[current + 1].title}` : "Dernière étape"}</p>
        </div>
        <div className="mt-2 flex gap-1.5" aria-hidden="true">
          {steps.map((s, i) => (
            <span key={s.title} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= current ? "bg-gradient-to-r from-ccr-gold to-ccr-magenta" : "bg-ccr-ink/10"}`} />
          ))}
        </div>
      </div>

      {steps.map((step, i) => (
        <div key={step.title} ref={(el) => { panels.current[i] = el; }} hidden={i !== current}>
          <div className="rounded-3xl border border-ccr-ink/[0.06] bg-white p-5 shadow-[0_20px_50px_-30px_rgba(32,28,22,0.35)] sm:p-7">
            <h2 className="font-display text-2xl font-black">{step.title}</h2>
            {step.hint ? <p className="mt-1 text-sm text-ccr-ink/60">{step.hint}</p> : null}
            <div className="mt-5 space-y-4">{step.content}</div>
          </div>
        </div>
      ))}

      <div className="mt-6 flex gap-3">
        {current > 0 ? (
          <button
            type="button"
            onClick={() => go(current - 1)}
            className="rounded-full border border-ccr-ink/15 bg-white px-6 py-3 text-sm font-semibold transition-colors hover:border-ccr-ink"
          >
            Retour
          </button>
        ) : null}
        {last ? (
          <button
            type="submit"
            className="flex-1 rounded-full bg-gradient-to-r from-ccr-gold to-ccr-magenta px-6 py-3 text-sm font-semibold text-white shadow-sm transition-transform active:scale-95"
          >
            Envoyer ma fiche
          </button>
        ) : (
          <button
            type="button"
            onClick={() => stepIsValid() && go(current + 1)}
            className="flex-1 rounded-full bg-ccr-ink px-6 py-3 text-sm font-semibold text-ccr-cream transition-transform active:scale-95"
          >
            Continuer
          </button>
        )}
      </div>
    </div>
  );
}
