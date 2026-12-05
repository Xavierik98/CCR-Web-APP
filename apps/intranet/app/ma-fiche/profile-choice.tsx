"use client";

import { useState } from "react";
import { Icon } from "@/components/icons";

export const HOW_HEARD = ["Un ami ou la famille", "Les réseaux sociaux", "En passant devant l'église", "Une recherche sur internet", "Un événement de l'église", "Autre"];

// Premier choix : nouveau venu ou membre qui met à jour sa fiche.
export function ProfileChoice({ initial, field }: { initial: "nouveau" | "membre" | null; field: string }) {
  const [choice, setChoice] = useState<"nouveau" | "membre" | null>(initial);
  const card = (active: boolean) =>
    `flex cursor-pointer flex-col gap-1 rounded-3xl border-2 p-5 transition-all ${active ? "border-transparent bg-gradient-to-br from-ccr-gold-light/30 to-ccr-orange/15 shadow-lg shadow-ccr-orange/15 ring-2 ring-ccr-gold" : "border-ccr-ink/10 bg-white hover:border-ccr-gold/60"}`;
  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Votre situation">
        <label className={card(choice === "nouveau")}>
          <input type="radio" name="profil" value="nouveau" required checked={choice === "nouveau"} onChange={() => setChoice("nouveau")} className="sr-only" />
          <span className="mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-ccr-gold-light to-ccr-orange text-ccr-ink">
            <Icon name="heart" className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-black">Je suis nouveau / nouvelle</span>
          <span className="text-sm text-ccr-ink/60">C&rsquo;est ma première venue, ou je viens depuis peu.</span>
        </label>
        <label className={card(choice === "membre")}>
          <input type="radio" name="profil" value="membre" required checked={choice === "membre"} onChange={() => setChoice("membre")} className="sr-only" />
          <span className="mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-ccr-sky to-ccr-blue text-white">
            <Icon name="users" className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-black">Je suis déjà membre</span>
          <span className="text-sm text-ccr-ink/60">Je mets à jour mes informations.</span>
        </label>
      </div>
      {choice === "nouveau" ? (
        <label className="block">
          <span className="text-sm font-semibold text-ccr-ink">Comment avez-vous connu l&rsquo;église ?</span>
          <select name="howHeard" className={field} defaultValue="">
            <option value="">Choisir…</option>
            {HOW_HEARD.map((h) => (
              <option key={h} value={h}>{h}</option>
            ))}
          </select>
          <span className="mt-2 block text-xs text-ccr-ink/55">Bienvenue dans la famille CCR ! Une personne de l&rsquo;église vous contactera pour faire connaissance.</span>
        </label>
      ) : null}
    </>
  );
}
