"use client";

import { useState } from "react";
import { unitsFor } from "@/lib/department-roles";
import { NeedItems } from "./need-items";

// Choix du département puis lignes de l'état de besoin, avec les unités
// propres à ce département. Les champs intermédiaires (objet, justification)
// sont passés en enfants.
export function NeedDepartmentFields({
  departments,
  defaultDepartment,
  selectClassName,
  children,
}: {
  departments: { id: string; name: string }[];
  defaultDepartment?: string;
  selectClassName: string;
  children: React.ReactNode;
}) {
  const [deptId, setDeptId] = useState(defaultDepartment ?? (departments.length === 1 ? departments[0].id : ""));
  const name = departments.find((d) => d.id === deptId)?.name;
  return (
    <>
      <label className="block">
        <span className="text-sm font-semibold text-ccr-ink">Département</span>
        <select name="departmentId" required value={deptId} onChange={(e) => setDeptId(e.target.value)} className={selectClassName}>
          {departments.length > 1 ? <option value="">Choisir…</option> : null}
          {departments.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </label>
      {children}
      <div>
        <p className="mb-2 text-sm font-semibold">Ce qu&rsquo;il faut</p>
        <NeedItems units={unitsFor(name)} />
      </div>
    </>
  );
}
