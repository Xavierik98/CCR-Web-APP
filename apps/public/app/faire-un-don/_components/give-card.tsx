"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "../../_components/icon";
import { ACCES_TRAM, ADRESSE, MAPS_DIRECTIONS_URL } from "../../_data/contact";
import type { Campagne } from "../../_data/engagements";
import { getNextOccurrence, PROGRAMME } from "../../_data/programme";
import { buildWhatsAppLink } from "../../_data/whatsapp";

const MONTANTS = [100, 200, 500, 1000];
const MAX = 1_000_000;
const RASSEMBLEMENTS = PROGRAMME.filter((p) => ["Dimanche", "Mardi", "Vendredi"].includes(p.jour));
const espace = (n: number) => n.toLocaleString("fr-FR").replace(/\s/g, "\u202f");

// Le geste au centre de la page : le rythme, le montant, puis la façon de le
// remettre. Le montant choisi suit la personne (message WhatsApp, engagement) :
// elle ne le ressaisit jamais. Aucun paiement n'est encaissé par le site.
export function GiveCard({ campagnes, rib }: { campagnes: Pick<Campagne, "id" | "nom" | "mensuel">[]; rib: { titulaire: string; banque: string | null; numero: string } | null }) {
  const [mensuel, setMensuel] = useState(false);
  const [montant, setMontant] = useState("200");
  const [etape, setEtape] = useState<"montant" | "moyen">("montant");
  const [copie, setCopie] = useState(false);
  const [prochain, setProchain] = useState<{ titre: string; quand: string; horaire: string } | null>(null);
  const titre = useRef<HTMLHeadingElement>(null);
  const champ = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const now = new Date();
    const [n] = RASSEMBLEMENTS.map((item) => ({ item, date: getNextOccurrence(item, now) })).sort((a, b) => +a.date - +b.date);
    setProchain({ titre: n.item.titre, quand: n.date.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }), horaire: n.item.horaire });
  }, []);

  const n = Number(montant) || 0;
  const rythme = mensuel ? " chaque mois" : "";
  const campagne = campagnes.find((c) => c.mensuel === mensuel);
  const engagement = campagne ? `/engagement/${campagne.id}?montant=${n}` : null;
  const aller = (e: typeof etape) => {
    setEtape(e);
    requestAnimationFrame(() => {
      const t = titre.current;
      t?.focus({ preventScroll: true });
      // Téléphone : la suite est plus courte, on remonte pour voir le montant.
      const haut = t?.getBoundingClientRect().top ?? 200;
      if (haut < 170) window.scrollBy({ top: haut - 170, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    });
  };

  if (etape === "moyen") {
    const ligne = "group flex w-full items-center gap-4 rounded-3xl border border-ccr-ink/15 bg-white p-4 text-left transition-colors hover:border-ccr-ink sm:p-5";
    const rond = "flex h-12 w-12 shrink-0 items-center justify-center rounded-full";
    return (
      <div className="don-ouvre">
        <button type="button" onClick={() => aller("montant")} className="-ml-2 inline-flex items-center gap-2 rounded-full px-2 py-1 text-sm font-semibold text-ccr-ink/75 hover:text-ccr-ink">
          <span aria-hidden="true">&larr;</span> Modifier le montant
        </button>
        <h2 ref={titre} tabIndex={-1} className="mt-4 font-display text-4xl font-black leading-[1.02] tracking-tight outline-none [font-variant-numeric:lining-nums] sm:text-5xl">
          {espace(n)} MAD<span className="block text-ccr-gold-deep">{mensuel ? "chaque mois" : "une fois"}</span>
        </h2>
        <p className="mt-3 text-ccr-ink/75">Comment souhaitez-vous le remettre&nbsp;?</p>

        <div className="mt-6 space-y-3">
          {rib ? (
            <div className="rounded-3xl border border-ccr-ink/15 bg-white p-5">
              <div className="flex items-center gap-4">
                <span className={`${rond} bg-ccr-blue text-white`}><Icon name="bank" className="h-5 w-5" /></span>
                <span>
                  <span className="block font-bold">Par virement</span>
                  <span className="block text-sm text-ccr-ink/75">{rib.titulaire}{rib.banque ? `, ${rib.banque}` : ""}</span>
                </span>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ccr-cream p-4">
                <span className="break-all font-mono text-sm">{rib.numero}</span>
                <button type="button" onClick={() => navigator.clipboard?.writeText(rib.numero).then(() => setCopie(true), () => {})} className="rounded-full bg-ccr-ink px-4 py-2 text-sm font-bold text-ccr-cream">{copie ? "Copié" : "Copier"}</button>
              </div>
            </div>
          ) : (
            <a href={buildWhatsAppLink(`Bonjour, je souhaite donner ${n} MAD${rythme} à CCR Famille par virement. Pouvez-vous m'envoyer le RIB ?`)} target="_blank" rel="noopener noreferrer" className={ligne}>
              <span className={`${rond} bg-ccr-blue text-white`}><Icon name="bank" className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">Par virement</span>
                <span className="block text-sm text-ccr-ink/75">Demandez le RIB sur WhatsApp en un message</span>
              </span>
              <span aria-hidden="true" className="text-xl transition-transform group-hover:translate-x-1">&rarr;</span>
            </a>
          )}
          {engagement ? (
            <Link href={engagement} className={ligne}>
              <span className={`${rond} bg-ccr-magenta text-white`}><Icon name="heart" className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{mensuel ? "Engagement mensuel" : "Promesse de don"}</span>
                <span className="block text-sm text-ccr-ink/75">{mensuel ? "Suivi par la trésorerie, avec un petit rappel" : campagne!.nom}</span>
              </span>
              <span aria-hidden="true" className="text-xl transition-transform group-hover:translate-x-1">&rarr;</span>
            </Link>
          ) : null}
          <a href={MAPS_DIRECTIONS_URL} target="_blank" rel="noopener noreferrer" className={ligne}>
            <span className={`${rond} bg-ccr-gold text-ccr-ink`}><Icon name="map" className="h-5 w-5" /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-bold">En main propre, au prochain rassemblement</span>
              <span className="block text-sm text-ccr-ink/75 first-letter:uppercase">{prochain ? `${prochain.quand}, ${prochain.horaire}` : "Dimanche, mardi et vendredi"}</span>
            </span>
            <span aria-hidden="true" className="text-xl transition-transform group-hover:translate-x-1">&rarr;</span>
          </a>
        </div>
        <p className="mt-5 text-sm text-ccr-ink/70">{ADRESSE}. {ACCES_TRAM}</p>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (n > 0) aller("moyen");
      }}
    >
      <h2 ref={titre} tabIndex={-1} className="sr-only">Votre don</h2>
      <fieldset>
        <legend className="sr-only">Rythme</legend>
        <div className="relative grid grid-cols-2 rounded-full bg-ccr-ink/[0.07] p-1.5">
          <span aria-hidden="true" className={`absolute inset-y-1.5 left-1.5 w-[calc(50%-0.375rem)] rounded-full bg-white shadow-[0_6px_18px_-8px_rgba(32,28,22,0.5)] transition-transform duration-300 ease-out ${mensuel ? "translate-x-full" : ""}`} />
          {[false, true].map((m) => (
            <label key={String(m)} className="relative cursor-pointer">
              <input type="radio" name="rythme" checked={mensuel === m} onChange={() => setMensuel(m)} className="peer sr-only" />
              <span className={`flex h-12 items-center justify-center gap-2 rounded-full text-[15px] font-bold transition-colors peer-focus-visible:ring-4 peer-focus-visible:ring-ccr-gold/50 ${mensuel === m ? "text-ccr-ink" : "text-ccr-ink/70"}`}>
                {m ? <Icon name="heart" className={`h-4 w-4 transition-colors ${mensuel ? "text-ccr-magenta" : ""}`} /> : null}
                {m ? "Chaque mois" : "Une fois"}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* Le montant, en très grand : c'est aussi le champ de saisie. */}
      <label className="mt-7 flex cursor-text items-baseline justify-center gap-3 sm:mt-9">
        {/* Le champ prend exactement la largeur du nombre écrit. */}
        <span className={`relative inline-block font-display font-black leading-none tracking-[-0.03em] [font-variant-numeric:lining-nums] ${montant.length > 5 ? "text-[3.6rem] sm:text-[4.6rem]" : "text-[5.6rem] sm:text-[7.5rem]"}`}>
          <span aria-hidden="true" className="invisible whitespace-pre px-[0.04em]">{montant ? espace(Number(montant)) : "0"}</span>
          <input
            ref={champ}
            value={montant ? espace(Number(montant)) : ""}
            onChange={(e) => {
              const v = e.target.value.replace(/\D/g, "").replace(/^0+/, "");
              if (Number(v || 0) <= MAX) setMontant(v);
            }}
            onFocus={(e) => e.target.select()}
            inputMode="numeric"
            autoComplete="off"
            placeholder="0"
            aria-label="Montant en dirhams"
            style={{ font: "inherit", letterSpacing: "inherit", fontVariantNumeric: "inherit" }}
            className="absolute inset-0 w-full border-0 bg-transparent p-0 text-center text-ccr-ink caret-ccr-magenta outline-none placeholder:text-ccr-ink/25"
          />
        </span>
        <span className="font-display text-2xl font-black text-ccr-gold-deep sm:text-3xl">MAD</span>
      </label>

      <div role="group" aria-label="Montants proposés" className="mt-6 grid grid-cols-4 gap-2 sm:mt-8 sm:gap-3">
        {MONTANTS.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={n === m}
            onClick={() => setMontant(String(m))}
            className={`h-14 rounded-2xl text-lg font-bold transition-all [font-variant-numeric:lining-nums] active:scale-95 ${n === m ? "bg-ccr-gold text-ccr-ink shadow-[0_12px_24px_-12px_rgba(227,166,56,0.9)]" : "bg-white text-ccr-ink ring-1 ring-inset ring-ccr-ink/15 hover:ring-ccr-ink"}`}
          >
            {espace(m)}
          </button>
        ))}
      </div>
      <p className="mt-3 text-center text-sm text-ccr-ink/70">
        Un autre montant&nbsp;?{" "}
        <button type="button" onClick={() => champ.current?.focus()} className="font-semibold text-ccr-ink underline underline-offset-4 hover:text-ccr-magenta">Écrivez-le</button>
      </p>

      <button type="submit" disabled={n <= 0} className="mt-7 flex h-16 w-full items-center justify-center gap-2 rounded-full bg-ccr-ink px-6 text-lg font-bold text-ccr-cream transition-colors [font-variant-numeric:lining-nums] hover:bg-ccr-magenta disabled:opacity-40">
        {n > 0 ? `Donner ${espace(n)} MAD${rythme}` : "Choisissez un montant"}
      </button>
      <p className="mt-4 text-center text-sm text-ccr-ink/70">Rien n&rsquo;est débité ici : vous choisissez ensuite comment remettre votre don.</p>
    </form>
  );
}
