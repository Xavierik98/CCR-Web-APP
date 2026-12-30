"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { agendaLink, getNextActivities, lieu } from "../_data/programme";

const JOURS_COURTS = ["Dim", "Lun", "Mar", "Mer", "Jeu", "Ven", "Sam"];
const MOIS_COURTS = [
  "Janv",
  "Févr",
  "Mars",
  "Avr",
  "Mai",
  "Juin",
  "Juil",
  "Août",
  "Sept",
  "Oct",
  "Nov",
  "Déc",
];

const COULEURS = {
  gold: "bg-ccr-gold/15 text-ccr-gold-deep",
  magenta: "bg-ccr-magenta/10 text-ccr-magenta",
  blue: "bg-ccr-blue/10 text-ccr-blue",
};

// Calcule côté client (après montage, pour éviter tout décalage avec l'heure
// de génération de la page statique) les trois prochains rendez-vous du
// programme : les cartes changent donc seules, au fil des jours.
export function NextActivity() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => setNow(new Date()), []);
  if (!now) return <div aria-hidden="true" className="mt-6 h-40" />;

  return (
    <>
      <div className="mt-6 grid gap-3 md:grid-cols-3 md:gap-5">
        {getNextActivities(now, 3).map(({ item, date }) => (
          <article key={item.titre} className="flex overflow-hidden rounded-3xl border border-ccr-ink/10 bg-white shadow-[0_10px_30px_-18px_rgba(32,28,22,0.35)] transition-shadow hover:shadow-md">
            <div className={`flex w-24 shrink-0 flex-col items-center justify-center px-3 py-5 text-center ${COULEURS[item.accent]}`}>
              <span className="text-xs font-semibold uppercase tracking-wide">{JOURS_COURTS[date.getDay()]}</span>
              <span className="font-display text-3xl font-black text-ccr-ink [font-variant-numeric:lining-nums]">{String(date.getDate()).padStart(2, "0")}</span>
              <span className="text-xs font-semibold uppercase tracking-wide text-ccr-ink/70">{MOIS_COURTS[date.getMonth()]}</span>
            </div>
            <div className="min-w-0 flex-1 px-4 py-4">
              <h3 className="font-display text-lg font-bold leading-tight">{item.titre}</h3>
              <p className="mt-1.5 text-sm font-semibold text-ccr-ink/80">{item.horaire}</p>
              <p className="text-sm text-ccr-ink/70">{lieu(item)}</p>
              <a href={agendaLink(item, date)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs font-semibold text-ccr-magenta hover:underline">
                Ajouter à mon agenda
              </a>
            </div>
          </article>
        ))}
      </div>
      <Link href="/cultes-et-programmes" className="mt-5 inline-block text-sm font-semibold text-ccr-magenta hover:underline">
        Tout le programme &rarr;
      </Link>
    </>
  );
}
