"use client";

import { useEffect, useState } from "react";
import { agendaLink, getNextActivities, lieu } from "../../_data/programme";

function reste(ms: number) {
  const min = Math.max(0, Math.floor(ms / 60000));
  const [j, h, m] = [Math.floor(min / 1440), Math.floor((min % 1440) / 60), min % 60];
  return [j ? `${j} j` : "", h ? `${h} h` : "", !j ? `${m} min` : ""].filter(Boolean).join(" ");
}

// Prochain rendez-vous de la semaine, avec le temps qui reste. Calculé sur
// l'appareil du visiteur : l'encadré est toujours à jour.
export function NextMeeting() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);
  if (!now) return <div aria-hidden="true" className="mt-8 h-[92px]" />;
  const { item, date } = getNextActivities(now, 1)[0];
  return (
    <div className="mx-auto mt-8 flex max-w-xl flex-col items-center gap-3 rounded-3xl border border-ccr-cream/15 bg-ccr-cream/[0.08] px-5 py-4 text-left backdrop-blur-md sm:flex-row sm:justify-between">
      <div className="text-center sm:text-left">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ccr-gold-light">Prochain rendez-vous dans <span className="whitespace-nowrap">{reste(date.getTime() - now.getTime())}</span></p>
        <p className="mt-1 font-display text-lg font-bold">{item.titre}</p>
        <p className="text-sm text-ccr-cream/75">
          <span className="capitalize">{date.toLocaleDateString("fr-FR", { weekday: "long" })}</span>, {item.horaire}, {lieu(item).toLowerCase().replace("ccr casablanca", "CCR Casablanca")}
        </p>
      </div>
      <a href={agendaLink(item, date)} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-full bg-ccr-gold px-5 py-2.5 text-sm font-semibold text-ccr-ink transition-colors hover:bg-ccr-gold-light">
        Ajouter à mon agenda
      </a>
    </div>
  );
}
