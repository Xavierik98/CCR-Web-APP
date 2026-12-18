"use client";

import { useState } from "react";
import { rolesFor } from "@/lib/department-roles";

type D = { id: string; name: string };

const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Deux questions distinctes : le département dont la personne fait partie
// (un seul) et les départements où elle sert comme ouvrier (plusieurs, avec
// son rôle dans chacun).
export function DepartmentStep({ departments, field, subgroups = {} }: { departments: D[]; field: string; subgroups?: Record<string, D[]> }) {
  const [belongs, setBelongs] = useState("");
  const [serves, setServes] = useState<string[]>([]);
  const [looking, setLooking] = useState(false);
  // L'Écodim réunit les enfants : un adulte n'y appartient pas, il peut y servir.
  const belongOptions = departments.filter((d) => !plain(d.name).includes("ecodim"));
  const groups = belongs ? subgroups[belongs] ?? [] : [];

  return (
    <>
      <div>
        <label className="block">
          <span className="text-sm font-semibold text-ccr-ink">Département d&rsquo;appartenance</span>
          <span className="block text-xs text-ccr-ink/55">
            Le département dont vous faites partie comme membre, même si vous n&rsquo;y rendez pas de service. Exemple : un jeune fait partie de la Jeunesse (JCCR). Un seul choix.
          </span>
          <select name="belongsId" className={field} value={belongs} onChange={(e) => setBelongs(e.target.value)}>
            <option value="">Aucun département d&rsquo;appartenance</option>
            {belongOptions.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </label>
        {groups.length ? (
          <label className="mt-3 block">
            <span className="text-sm font-semibold text-ccr-ink">Mon groupe dans ce département</span>
            <select key={`g-${belongs}`} name="subgroupId" className={field} defaultValue="">
              <option value="">Pas encore de groupe</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
            <span className="mt-1 block text-xs text-ccr-ink/55">Sans groupe, un responsable vous contactera pour vous accueillir.</span>
          </label>
        ) : null}
      </div>

      <fieldset>
        <legend className="text-sm font-semibold text-ccr-ink">Département(s) de service</legend>
        <p className="text-xs text-ccr-ink/55">
          Les départements où vous servez régulièrement comme ouvrier. Cochez-en autant que nécessaire, puis précisez votre rôle dans chacun. Ne cochez rien si vous ne servez pas encore.
        </p>
        <div className="mt-2 space-y-2">
          {departments.map((d) => {
            const on = serves.includes(d.id);
            return (
              <div key={d.id} className={`rounded-2xl border px-4 py-3 transition-colors ${on ? "border-ccr-gold bg-ccr-gold/10" : "border-ccr-ink/10 bg-white"}`}>
                <label className="flex items-center gap-3 text-sm font-semibold">
                  <input
                    type="checkbox"
                    name="serves"
                    value={d.id}
                    checked={on}
                    onChange={(e) => setServes((s) => (e.target.checked ? [...s, d.id] : s.filter((x) => x !== d.id)))}
                    className="h-5 w-5 shrink-0 accent-ccr-gold"
                  />
                  {d.name}
                </label>
                {on ? (
                  <label className="mt-2 block pl-8">
                    <span className="text-xs font-semibold text-ccr-ink/70">Mon rôle dans ce département *</span>
                    <select name={`role_${d.id}`} required className={field} defaultValue="">
                      <option value="" disabled>Choisir…</option>
                      {rolesFor(d.name).map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </label>
                ) : null}
              </div>
            );
          })}
        </div>
      </fieldset>

      <div className="rounded-2xl bg-ccr-cream p-4">
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" name="chercheService" checked={looking} onChange={(e) => setLooking(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-ccr-gold" />
          <span>
            <span className="font-semibold">Je souhaite servir, mais je ne sais pas encore où</span>
            <span className="block text-xs text-ccr-ink/55">Un responsable vous contactera pour en parler.</span>
          </span>
        </label>
        {looking ? (
          <div className="mt-3 grid gap-1.5 pl-8 sm:grid-cols-2">
            <p className="text-xs text-ccr-ink/60 sm:col-span-2">Les départements qui vous attirent (facultatif) :</p>
            {departments.map((d) => (
              <label key={d.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="souhaits" value={d.id} className="h-4 w-4 accent-ccr-gold" />
                {d.name}
              </label>
            ))}
          </div>
        ) : null}
      </div>
    </>
  );
}
