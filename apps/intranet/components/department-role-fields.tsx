"use client";

import { useState } from "react";
import { intranetRolesFor } from "@/lib/department-roles";

const field = "w-full rounded-xl border border-ccr-ink/15 bg-white px-3 py-2.5 text-base outline-none focus:border-ccr-gold md:text-sm";

// Département puis poste : la liste des postes est celle du département
// choisi, la même que sur sa page. Plus d'intitulé libre qui ne correspond à rien.
export function DepartmentRoleFields({ departments }: { departments: { id: string; name: string }[] }) {
  const [id, setId] = useState("");
  const name = departments.find((d) => d.id === id)?.name;
  return (
    <>
      <select aria-label="Département" name="departmentId" required value={id} onChange={(e) => setId(e.target.value)} className={field}>
        <option value="">Ajouter à un département, ou changer son poste…</option>
        {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
      </select>
      <select aria-label="Poste" name="role" key={id} disabled={!name} defaultValue="" className={`${field} disabled:opacity-60`}>
        <option value="">{name ? "Membre, sans poste particulier" : "Poste : choisissez d'abord le département"}</option>
        {name ? intranetRolesFor(name).filter((r) => r !== "Membre").map((r) => <option key={r} value={r}>{r}</option>) : null}
      </select>
    </>
  );
}
