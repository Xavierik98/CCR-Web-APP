"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { classifyMany, classifyMember, setAttendance } from "../actions";

type Category = "MAN" | "WOMAN" | "CHILD" | "UNKNOWN";
type Row = { id: string; lastName: string; firstName: string; present: boolean; online: boolean; category: Category; guess: "MAN" | "WOMAN" | null };

const GROUPS: { key: Category; label: string; present: string; text: string; bar: string; ring: string; tint: string; edge: string; chip: string }[] = [
  { key: "WOMAN", label: "Femmes", present: "Femmes présentes", text: "text-ccr-magenta", bar: "bg-ccr-magenta", ring: "border-ccr-magenta/25", tint: "bg-ccr-magenta/10", edge: "border-l-ccr-magenta", chip: "bg-ccr-magenta text-white" },
  { key: "MAN", label: "Hommes", present: "Hommes présents", text: "text-ccr-blue", bar: "bg-ccr-blue", ring: "border-ccr-blue/25", tint: "bg-ccr-blue/10", edge: "border-l-ccr-blue", chip: "bg-ccr-blue text-white" },
  { key: "CHILD", label: "Enfants", present: "Enfants présents", text: "text-ccr-gold-deep", bar: "bg-ccr-gold", ring: "border-ccr-gold/40", tint: "bg-ccr-gold/15", edge: "border-l-ccr-gold", chip: "bg-ccr-gold text-ccr-ink" },
  { key: "UNKNOWN", label: "À classer", present: "À classer", text: "text-ccr-ink/70", bar: "bg-ccr-ink/40", ring: "border-ccr-ink/15", tint: "bg-ccr-ink/5", edge: "border-l-ccr-ink/30", chip: "bg-ccr-ink text-ccr-cream" },
];

const CLASSES: { key: Exclude<Category, "UNKNOWN">; short: string; label: string }[] = [
  { key: "MAN", short: "H", label: "Homme" },
  { key: "WOMAN", short: "F", label: "Femme" },
  { key: "CHILD", short: "E", label: "Enfant" },
];

// Pointage en direct : chaque case cochée est enregistrée aussitôt. Une
// personne présente l'est sur place ou en ligne ; les deux comptent comme
// présence. Les personnes sans catégorie se classent ici d'un clic.
export function Checklist({
  eventId,
  eventLabel,
  rows,
  onlineWithoutName,
  editable,
  reports,
}: {
  eventId: string;
  eventLabel: string;
  rows: Row[];
  onlineWithoutName: number;
  editable: boolean;
  reports: boolean;
}) {
  const [query, setQuery] = useState("");
  const [only, setOnly] = useState<Category | "ALL">("ALL");
  const [checked, setChecked] = useState(() => new Set(rows.filter((r) => r.present).map((r) => r.id)));
  const [online, setOnline] = useState(() => new Set(rows.filter((r) => r.present && r.online).map((r) => r.id)));
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [copied, setCopied] = useState(false);
  const q = query.trim().toLowerCase();

  const counts = useMemo(() => {
    const c = { MAN: 0, WOMAN: 0, CHILD: 0, UNKNOWN: 0, onSite: 0, online: onlineWithoutName };
    for (const r of rows) {
      if (!checked.has(r.id)) continue;
      if (online.has(r.id)) {
        c.online += 1;
      } else {
        c[r.category] += 1;
        c.onSite += 1;
      }
    }
    return c;
  }, [rows, checked, online, onlineWithoutName]);

  function save(id: string, present: boolean, isOnline: boolean) {
    const before = { checked: new Set(checked), online: new Set(online) };
    const nextChecked = new Set(checked);
    const nextOnline = new Set(online);
    if (present) nextChecked.add(id);
    else nextChecked.delete(id);
    if (present && isOnline) nextOnline.add(id);
    else nextOnline.delete(id);
    setChecked(nextChecked);
    setOnline(nextOnline);
    startTransition(async () => {
      try {
        await setAttendance(eventId, id, present, isOnline);
        setStatus("saved");
        router.refresh();
      } catch {
        setChecked(before.checked);
        setOnline(before.online);
        setStatus("error");
      }
    });
  }

  function classify(id: string, category: Exclude<Category, "UNKNOWN">) {
    startTransition(async () => {
      try {
        await classifyMember(eventId, id, category);
        setStatus("saved");
        router.refresh();
      } catch {
        setStatus("error");
      }
    });
  }

  // Valide toutes les suggestions visibles (sexe deviné d'après le prénom).
  function applySuggestions(list: Row[]) {
    const items = list.filter((r) => r.guess).map((r) => ({ id: r.id, category: r.guess! }));
    if (!items.length) return;
    startTransition(async () => {
      try {
        await classifyMany(eventId, items);
        setStatus("saved");
        router.refresh();
      } catch {
        setStatus("error");
      }
    });
  }

  const report = [
    `Rapport de présence - ${eventLabel}`,
    `Présents sur place : ${counts.onSite}`,
    `Hommes : ${counts.MAN}`,
    `Femmes : ${counts.WOMAN}`,
    `Enfants : ${counts.CHILD}`,
    `Connectés en ligne : ${counts.online}`,
  ].join("\n");

  const cards = [
    { label: "Sur place", value: counts.onSite, cls: "bg-ccr-ink text-ccr-cream", text: "" },
    ...GROUPS.slice(0, 3).map((g) => ({ label: g.present, value: counts[g.key], cls: `border bg-white ${g.ring}`, text: g.text })),
    { label: "En ligne", value: counts.online, cls: "border border-ccr-blue/25 bg-ccr-blue/5", text: "text-ccr-blue" },
  ];

  return (
    <div>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className={`rounded-2xl p-4 sm:p-5 ${c.cls}`}>
            <p className="text-sm opacity-70">{c.label}</p>
            <p className={`mt-1 font-display text-3xl font-black [font-variant-numeric:lining-nums] sm:text-4xl ${c.text}`}>{c.value}</p>
          </div>
        ))}
      </div>

      <div className="sticky top-16 z-10 mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-ccr-ink/10 bg-white/95 px-4 py-3 backdrop-blur md:top-0">
        <input aria-label="Rechercher un nom ou un prénom"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un nom ou un prénom"
          className="min-w-[200px] flex-1 rounded-lg border border-ccr-ink/15 px-3 py-2 text-sm outline-none focus:border-ccr-gold"
        />
        <span className="text-sm font-semibold">
          {counts.onSite + counts.online - onlineWithoutName} présent(s)
        </span>
        <span className={`text-xs ${status === "error" ? "text-ccr-magenta" : "text-ccr-ink/70"}`} aria-live="polite">
          {!editable
            ? "Consultation seule"
            : pending
              ? "Enregistrement…"
              : status === "saved"
                ? "Enregistré"
                : status === "error"
                  ? "Échec de l'enregistrement, réessayez"
                  : ""}
        </span>
      </div>

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filtrer par catégorie">
        {[{ key: "ALL" as const, label: "Tous", chip: "bg-ccr-ink text-ccr-cream" }, ...GROUPS.filter((g) => g.key !== "UNKNOWN" || rows.some((r) => r.category === "UNKNOWN"))].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setOnly(f.key)}
            aria-pressed={only === f.key}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${only === f.key ? f.chip : "border border-ccr-ink/15 bg-white text-ccr-ink/70 hover:border-ccr-ink"}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {editable ? (
        <p className="mb-4 text-xs text-ccr-ink/70">
          Cochez les présents. Pour une personne qui a suivi le rassemblement à distance, touchez ensuite <span className="font-semibold text-ccr-blue">En ligne</span> à côté de son nom.
        </p>
      ) : null}

      <div className="space-y-5">
        {GROUPS.map((g) => {
          // Filtre Hommes ou Femmes : on montre aussi les personnes pas encore
          // classées qui pourraient l'être (sinon elles manqueraient à la liste).
          const withUnknown = g.key === "UNKNOWN" && (only === "MAN" || only === "WOMAN");
          const list = rows.filter((r) => r.category === g.key && (!withUnknown || r.guess === only || r.guess === null));
          if (!list.length || (only !== "ALL" && only !== g.key && !withUnknown)) return null;
          const suggestions = g.key === "UNKNOWN" ? list.filter((r) => r.guess).length : 0;
          const visible = list.filter((r) => !q || `${r.lastName} ${r.firstName}`.toLowerCase().includes(q));
          const presentHere = list.filter((r) => checked.has(r.id)).length;
          return (
            <section key={g.key} className={`overflow-hidden rounded-2xl border bg-white ${g.ring}`}>
              <header className="flex items-center justify-between gap-3 border-b border-ccr-ink/5 px-5 py-3">
                <h2 className={`flex items-center gap-2 font-display text-lg font-bold ${g.text}`}>
                  <span className={`h-2.5 w-2.5 rounded-full ${g.bar}`} />
                  {g.label}
                </h2>
                <span className="text-sm text-ccr-ink/70">
                  {g.key === "UNKNOWN" ? (
                    <span className="flex flex-wrap items-center justify-end gap-2">
                      <span>{withUnknown ? "Sexe pas encore enregistré : à vérifier" : "Choisissez H, F ou E pour chaque personne"}</span>
                      {editable && suggestions ? (
                        <button
                          type="button"
                          onClick={() => applySuggestions(list)}
                          className="rounded-full bg-ccr-ink px-3 py-1 text-xs font-semibold text-ccr-cream hover:bg-ccr-ink/85"
                        >
                          Valider les {suggestions} suggestion(s)
                        </button>
                      ) : null}
                    </span>
                  ) : (
                    <>
                      <span className={`font-bold ${g.text}`}>{presentHere}</span> présent(s) sur {list.length}
                    </>
                  )}
                </span>
              </header>
              <fieldset disabled={!editable} className="grid gap-x-4 gap-y-0.5 p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-3">
                {visible.length === 0 ? <p className="px-2 text-sm text-ccr-ink/70">Aucun résultat.</p> : null}
                {visible.map((row) => {
                  const isChecked = checked.has(row.id);
                  const isOnline = online.has(row.id);
                  return (
                    <div
                      key={row.id}
                      className={`flex items-center gap-2 rounded-lg border-l-4 px-2 py-1 ${isChecked ? `${g.tint} ${g.edge}` : "border-l-transparent"}`}
                    >
                      <label className={`flex min-w-0 flex-1 items-center gap-2.5 py-1 text-sm ${editable ? "cursor-pointer" : ""}`}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => save(row.id, e.target.checked, false)}
                          className="h-4 w-4 shrink-0 accent-ccr-gold"
                        />
                        <span className="min-w-0 truncate">
                          {row.lastName ? (
                            <>
                              <span className="font-semibold uppercase tracking-wide">{row.lastName}</span>{" "}
                              <span className="text-ccr-ink/80">{row.firstName}</span>
                            </>
                          ) : (
                            <span className="font-semibold">{row.firstName}</span>
                          )}
                        </span>
                      </label>
                      {g.key === "UNKNOWN" && editable ? (
                        <span className="flex shrink-0 gap-1">
                          {CLASSES.map((c) => (
                            <button
                              key={c.key}
                              type="button"
                              title={row.guess === c.key ? `${c.label} (suggéré d'après le prénom)` : c.label}
                              onClick={() => classify(row.id, c.key)}
                              className={`h-7 w-7 rounded-full border text-xs font-bold hover:border-ccr-ink hover:bg-ccr-ink hover:text-ccr-cream ${
                                row.guess === c.key
                                  ? c.key === "MAN"
                                    ? "border-ccr-blue bg-ccr-blue/10 text-ccr-blue"
                                    : "border-ccr-magenta bg-ccr-magenta/10 text-ccr-magenta"
                                  : "border-ccr-ink/15"
                              }`}
                            >
                              {c.short}
                            </button>
                          ))}
                        </span>
                      ) : null}
                      {isChecked && (editable || isOnline) ? (
                        <button
                          type="button"
                          onClick={() => save(row.id, true, !isOnline)}
                          aria-pressed={isOnline}
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                            isOnline ? "bg-ccr-blue text-white" : "border border-ccr-blue/30 text-ccr-blue hover:bg-ccr-blue/10"
                          }`}
                        >
                          En ligne
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </fieldset>
            </section>
          );
        })}
      </div>

      <section className="mt-8 rounded-2xl border border-ccr-ink/10 bg-white p-6">
        <h2 className="font-display text-xl font-bold">Rapport du rassemblement</h2>
        <div className="mt-4 grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <table className="w-full max-w-md text-sm">
            <tbody className="divide-y divide-ccr-ink/5">
              {GROUPS.slice(0, 3).map((g) => (
                <tr key={g.key}>
                  <td className="py-2">{g.label}</td>
                  <td className={`py-2 text-right font-semibold ${g.text}`}>{counts[g.key]}</td>
                </tr>
              ))}
              <tr className="border-t-2 border-ccr-ink/20">
                <td className="py-2 font-bold">Présents sur place</td>
                <td className="py-2 text-right font-display text-2xl font-black">{counts.onSite}</td>
              </tr>
              <tr>
                <td className="py-2">Connectés en ligne</td>
                <td className="py-2 text-right font-semibold text-ccr-blue">{counts.online}</td>
              </tr>
            </tbody>
          </table>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(report);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {
                  setCopied(false);
                }
              }}
              className="rounded-full border border-ccr-ink/20 px-5 py-2 text-sm font-semibold hover:border-ccr-ink"
            >
              {copied ? "Rapport copié" : "Copier pour WhatsApp"}
            </button>
            {reports ? (
              <>
            <a href={`/presences/${eventId}/export`} className="rounded-full border border-ccr-ink/20 px-5 py-2 text-sm font-semibold hover:border-ccr-ink">
              Exporter en Excel
            </a>
            <a href={`/presences/${eventId}/rapport`} className="rounded-full bg-ccr-gold px-5 py-2 text-sm font-semibold text-ccr-ink hover:bg-ccr-gold-light">
              Générer le rapport (PDF)
            </a>
              </>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}
