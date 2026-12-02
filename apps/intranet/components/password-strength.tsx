"use client";

import { useState } from "react";
import { PASSWORD_CHECKS, passwordProblem } from "@/lib/password-policy";

const LEVELS = [
  { label: "Trop faible", bar: "bg-red-500", text: "text-red-600" },
  { label: "Faible", bar: "bg-orange-500", text: "text-orange-600" },
  { label: "Moyen", bar: "bg-amber-400", text: "text-amber-600" },
  { label: "Presque", bar: "bg-lime-500", text: "text-lime-700" },
  { label: "Solide", bar: "bg-emerald-500", text: "text-emerald-700" },
];

// Champ de mot de passe avec jauge de couleur (rouge à vert) et critères
// cochés en direct, selon la même politique que le serveur.
export function PasswordStrength({ name = "password", className, email }: { name?: string; className?: string; email?: string }) {
  const [value, setValue] = useState("");
  const passed = PASSWORD_CHECKS.filter((c) => c.test(value)).length;
  const problem = value ? passwordProblem(value, email) : null;
  const level = value ? (problem ? LEVELS[Math.max(0, Math.min(passed, 5) - 1)] : LEVELS[4]) : null;
  const filled = value ? (problem ? Math.max(1, Math.min(passed, 4)) : 5) : 0;

  return (
    <div>
      <input
        name={name}
        type="password"
        required
        minLength={12}
        maxLength={128}
        autoComplete="new-password"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className={className}
      />
      <div className="mt-2 flex gap-1" aria-hidden="true">
        {LEVELS.map((l, i) => (
          <span key={l.label} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${i < filled && level ? level.bar : "bg-ccr-ink/10"}`} />
        ))}
      </div>
      <p className={`mt-1 text-xs font-semibold ${level?.text ?? "text-ccr-ink/50"}`} aria-live="polite">
        {level ? level.label : "Choisissez un mot de passe"}
        {problem && passed === PASSWORD_CHECKS.length ? ` : ${problem}` : ""}
      </p>
      <ul className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
        {PASSWORD_CHECKS.map((c) => {
          const ok = c.test(value);
          return (
            <li key={c.label} className={ok ? "text-emerald-700" : "text-ccr-ink/45"}>
              <span aria-hidden="true" className={`mr-1 inline-block h-1.5 w-1.5 rounded-full align-middle ${ok ? "bg-emerald-500" : "bg-ccr-ink/20"}`} />
              {c.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
