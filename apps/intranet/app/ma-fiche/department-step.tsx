"use client";

import { useState } from "react";
import { rolesFor } from "@/lib/department-roles";

// Département et rôle : le rôle dépend du département choisi. Une personne
// qui cherche où servir coche les départements qui l'intéressent.
export function DepartmentStep({ departments, field }: { departments: { id: string; name: string }[]; field: string }) {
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
      ) : (
        <label className="block">
          <span className={`text-sm font-semibold ${dept ? "text-ccr-ink" : "text-ccr-ink/40"}`}>Mon rôle dans ce département</span>
          <select key={choice} name="departmentRole" disabled={!dept} className={`${field} disabled:cursor-not-allowed disabled:opacity-50`} defaultValue="">
            <option value="">{dept ? "Choisir…" : "Choisissez d'abord un département"}</option>
            {roles.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </label>
      )}
    </>
  );
}
