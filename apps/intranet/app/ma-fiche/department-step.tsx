"use client";

import { useState } from "react";
import { rolesFor } from "@/lib/department-roles";

// Département et rôle : le rôle dépend du département choisi. Une personne
// qui cherche où servir coche les départements qui l'intéressent.
export function DepartmentStep({ departments, field, subgroups = {} }: { departments: { id: string; name: string }[]; field: string; subgroups?: Record<string, { id: string; name: string }[]> }) {
  const [choice, setChoice] = useState("");
  const dept = departments.find((d) => d.id === choice);
  const roles = dept ? rolesFor(dept.name) : [];

  return (
    <>
      <label className="block">
        <span className="text-sm font-semibold text-ccr-ink">Département où je sers</span>
        <select name="departmentId" className={field} value={choice} onChange={(e) => setChoice(e.target.value)}>
          <option value="">Aucun pour l&rsquo;instant</option>
          <option value="none">Je cherche où servir</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </label>

      {choice === "none" ? (
        <fieldset className="rounded-2xl bg-ccr-cream p-4">
          <legend className="px-1 text-sm font-semibold text-ccr-ink">Où aimeriez-vous servir ?</legend>
          <p className="mb-2 text-xs text-ccr-ink/60">Cochez un ou plusieurs départements : un responsable vous contactera.</p>
          <div className="grid gap-1.5 sm:grid-cols-2">
            {departments.map((d) => (
              <label key={d.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="souhaits" value={d.id} className="h-4 w-4 accent-ccr-gold" />
                {d.name}
              </label>
            ))}
          </div>
        </fieldset>
      ) : dept ? (
        <>
        {subgroups[dept.id]?.length ? (
          <label className="block">
            <span className="text-sm font-semibold text-ccr-ink">Mon groupe dans ce département</span>
            <select key={`g-${choice}`} name="subgroupId" className={field} defaultValue="">
              <option value="">Pas encore de groupe</option>
              {subgroups[dept.id].map((g) => (
                <option key={g.id} value={g.id}>{g.name}</option>
              ))}
            </select>
            <span className="mt-1 block text-xs text-ccr-ink/55">Sans groupe, un responsable vous contactera pour vous accueillir.</span>
          </label>
        ) : null}
        {/* Le rôle n'existe que dans un département : sans département, pas de rôle. */}
        <label className="block">
          <span className="text-sm font-semibold text-ccr-ink">Mon rôle dans ce département</span>
          <select key={choice} name="departmentRole" className={field} defaultValue="">
            <option value="">Choisir…</option>
            {roles.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </label>
        </>
      ) : null}
    </>
  );
}
