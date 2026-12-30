"use client";

import { useState, type ReactNode } from "react";
import { Icon } from "../../_components/icon";

export type Way = {
  id: string;
  icon: "home" | "bank" | "heart" | "gift";
  // Grand mot du panneau, puis la phrase qui l'explique.
  mot: string;
  titre: string;
  // Couleurs du logo, une par panneau.
  fond: string;
  contenu: ReactNode;
};

// Quatre façons de donner, en grands panneaux de couleur : celui que l'on
// touche s'ouvre, les autres se resserrent. Côte à côte sur ordinateur, l'un
// sous l'autre sur téléphone.
export function WaysToGive({ ways }: { ways: Way[] }) {
  const [open, setOpen] = useState(ways[0].id);
  return (
    <div className="flex flex-col gap-3 lg:h-[37rem] lg:flex-row lg:gap-4">
      {ways.map((w, i) => {
        const on = w.id === open;
        return (
          <section
            key={w.id}
            aria-label={w.titre}
            onClick={() => setOpen(w.id)}
            className={`group relative isolate min-w-0 overflow-hidden rounded-[2rem] shadow-[0_30px_60px_-35px_rgba(32,28,22,0.6)] transition-[flex-grow] duration-500 ease-[cubic-bezier(.2,.75,.15,1)] motion-reduce:transition-none lg:basis-0 ${w.fond} ${on ? "lg:grow-[4.6]" : "cursor-pointer lg:grow"}`}
          >
            {/* Panneau fermé : le mot debout (ordinateur) ou en ligne (téléphone). */}
            <button
              type="button"
              aria-expanded={on}
              aria-controls={`don-${w.id}`}
              onClick={() => setOpen(w.id)}
              className={`flex w-full items-center gap-4 px-5 text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-white/70 lg:absolute lg:inset-0 lg:flex-col lg:justify-between lg:px-0 lg:py-7 ${on ? "py-5 lg:pointer-events-none lg:opacity-0" : "py-5 lg:opacity-100"} lg:transition-opacity lg:duration-300`}
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/25 ring-1 ring-white/40 backdrop-blur-md transition-transform duration-300 group-hover:scale-105">
                <Icon name={w.icon} className="h-6 w-6" />
              </span>
              <span className="min-w-0 flex-1 font-display text-3xl font-black leading-none tracking-tight lg:flex-none lg:rotate-180 lg:whitespace-nowrap lg:text-5xl lg:[writing-mode:vertical-rl]">{w.mot}</span>
              <span aria-hidden="true" className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/25 text-xl leading-none transition-transform duration-300 lg:hidden ${on ? "rotate-45" : ""}`}>+</span>
            </button>

            <div id={`don-${w.id}`} className={`${on ? "block" : "hidden"} lg:h-full`}>
              <div className="don-ouvre relative flex h-full flex-col px-5 pb-6 lg:p-10">
                <span aria-hidden="true" className="pointer-events-none absolute -bottom-[0.3em] -right-3 -z-10 hidden select-none whitespace-nowrap font-display text-[9rem] font-black leading-none tracking-tighter opacity-[0.12] lg:block">{w.mot}</span>
                <span className="hidden items-center gap-3 lg:flex">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/25 ring-1 ring-white/40 backdrop-blur-md">
                    <Icon name={w.icon} className="h-6 w-6" />
                  </span>
                  <span className="text-sm font-bold">{i + 1} sur {ways.length}</span>
                </span>
                <h3 className="font-display text-2xl font-black leading-tight sm:text-3xl lg:mt-6 lg:max-w-lg lg:text-[2.6rem] lg:leading-[1.05]">{w.titre}</h3>
                <div className="mt-4 flex flex-1 flex-col">{w.contenu}</div>
              </div>
            </div>
          </section>
        );
      })}
    </div>
  );
}
