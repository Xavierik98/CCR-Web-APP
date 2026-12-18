"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { checkMeIn, findMe } from "./actions";

type Person = { id: string; name: string; hint: string | null };
const KEY = "ccr-pointage-moi";

// Je retrouve mon nom, je confirme : présence enregistrée. L'appareil se
// souvient de la personne pour les dimanches suivants.
export function CheckIn({ via }: { via?: string }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Person[] | null>(null);
  const [chosen, setChosen] = useState<Person | null>(null);
  const [remembered, setRemembered] = useState<Person | null>(null);
  const [done, setDone] = useState<{ firstName: string; already: boolean } | null>(null);
  const [closed, setClosed] = useState(false);
  const [pending, start] = useTransition();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
      if (saved?.id) setRemembered(saved);
    } catch {}
  }, []);

  function search(q: string) {
    setQuery(q);
    clearTimeout(timer.current);
    if (q.trim().length < 3) return setResults(null);
    timer.current = setTimeout(() => start(async () => {
      const r = await findMe(q);
      setClosed(r.closed);
      setResults(r.results);
    }), 250);
  }

  function confirm(p: Person) {
    start(async () => {
      const r = await checkMeIn(p.id, via ?? null);
      if (!r.ok) return setClosed(r.reason === "ferme");
      try {
        localStorage.setItem(KEY, JSON.stringify(p));
      } catch {}
      setDone({ firstName: r.firstName, already: r.already });
    });
  }

  const card = "rounded-3xl border border-ccr-ink/[0.06] bg-white p-5 shadow-[0_20px_50px_-30px_rgba(32,28,22,0.35)] sm:p-7";
  const primary = "w-full rounded-full bg-gradient-to-r from-ccr-gold-light via-ccr-gold to-ccr-orange px-6 py-4 text-base font-bold text-ccr-ink shadow-lg shadow-ccr-orange/25 transition-transform active:scale-95 disabled:opacity-60";

  if (done) {
    return (
      <div className={`${card} text-center`}>
        <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-ccr-sky to-ccr-blue text-4xl text-white shadow-lg shadow-ccr-blue/30" aria-hidden="true">✓</span>
        <p className="mt-4 font-display text-3xl font-black">Merci {done.firstName} !</p>
        <p className="mt-2 text-ccr-ink/65">{done.already ? "Votre présence était déjà enregistrée." : "Votre présence est enregistrée."} Bon rassemblement !</p>
      </div>
    );
  }

  if (closed) {
    return (
      <div className={`${card} text-center`}>
        <p className="font-display text-xl font-bold">Le pointage n&rsquo;est pas ouvert en ce moment</p>
        <p className="mt-2 text-sm text-ccr-ink/65">Il s&rsquo;ouvre le dimanche de 8h30 à 14h30, et pendant les rassemblements enregistrés par la communauté.</p>
      </div>
    );
  }

  if (chosen || remembered) {
    const p = (chosen ?? remembered)!;
    return (
      <div className={card}>
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-ccr-magenta">{chosen ? "C'est bien vous ?" : "Bon retour !"}</p>
        <p className="mt-2 font-display text-3xl font-black">{p.name}</p>
        {p.hint ? <p className="text-sm text-ccr-ink/55">{p.hint}</p> : null}
        <button type="button" disabled={pending} onClick={() => confirm(p)} className={`mt-6 ${primary}`}>
          {pending ? "Enregistrement…" : "Je confirme ma présence"}
        </button>
        <button
          type="button"
          onClick={() => {
            setChosen(null);
            setRemembered(null);
            try {
              localStorage.removeItem(KEY);
            } catch {}
          }}
          className="mt-3 w-full rounded-full px-6 py-3 text-sm font-semibold text-ccr-ink/60 hover:text-ccr-ink"
        >
          Ce n&rsquo;est pas moi
        </button>
      </div>
    );
  }

  return (
    <div className={card}>
      <label className="block">
        <span className="font-display text-xl font-bold">Retrouvez votre nom</span>
        <input
          autoFocus
          value={query}
          onChange={(e) => search(e.target.value)}
          placeholder="Tapez votre prénom ou votre nom"
          autoComplete="off"
          className="mt-3 w-full rounded-2xl border border-ccr-ink/10 bg-ccr-cream/60 px-4 py-4 text-lg outline-none focus:border-ccr-gold focus:bg-white focus:ring-2 focus:ring-ccr-gold/30"
        />
      </label>
      {query.trim().length > 0 && query.trim().length < 3 ? <p className="mt-2 text-xs text-ccr-ink/50">Encore quelques lettres…</p> : null}
      {results ? (
        results.length ? (
          <ul className="mt-4 space-y-2">
            {results.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => setChosen(r)} className="flex w-full items-center justify-between gap-3 rounded-2xl border border-ccr-ink/10 px-4 py-3.5 text-left transition-colors hover:border-ccr-gold hover:bg-ccr-gold/5">
                  <span className="text-lg font-semibold">{r.name}</span>
                  <span className="text-xs text-ccr-ink/50">{r.hint}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 text-sm text-ccr-ink/60">Aucun nom ne correspond.</p>
        )
      ) : null}
      {results ? (
        <div className="mt-6 rounded-2xl bg-ccr-cream p-4 text-sm">
          <p className="font-semibold">Je ne trouve pas mon nom</p>
          <p className="mt-1 text-ccr-ink/60">Remplissez votre fiche : vous serez ajouté(e) à la liste. Le protocole peut aussi vous pointer.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/ma-fiche?nouveau=1" className="rounded-full bg-ccr-ink px-4 py-2 font-semibold text-ccr-cream">Je suis nouveau / nouvelle</Link>
            <Link href="/ma-fiche?profil=membre" className="rounded-full border border-ccr-ink/15 bg-white px-4 py-2 font-semibold">Je suis membre</Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
