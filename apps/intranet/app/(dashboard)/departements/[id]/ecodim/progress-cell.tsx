"use client";

import { useState, useTransition } from "react";
import { setProgress } from "./actions";

const LEVELS: Record<string, { label: string; cls: string }> = {
  "": { label: "–", cls: "border-ccr-ink/10 bg-white text-ccr-ink/40" },
  ACQUIS: { label: "Acquis", cls: "border-transparent bg-ccr-sky/25 text-ccr-blue" },
  EN_COURS: { label: "En cours", cls: "border-transparent bg-ccr-gold-light/40 text-ccr-gold-deep" },
  A_REVOIR: { label: "À revoir", cls: "border-transparent bg-ccr-magenta/15 text-ccr-magenta" },
};

export function ProgressCell({ lessonId, memberId, level, editable }: { lessonId: string; memberId: string; level: string; editable: boolean }) {
  const [value, setValue] = useState(level);
  const [pending, start] = useTransition();
  const l = LEVELS[value] ?? LEVELS[""];
  if (!editable) return <span className={`inline-block rounded-full border px-2 py-1 text-[11px] font-semibold ${l.cls}`}>{l.label}</span>;
  return (
    <select
      value={value}
      disabled={pending}
      aria-label="Niveau"
      onChange={(e) => {
        const v = e.target.value;
        setValue(v);
        start(async () => {
          await setProgress(lessonId, memberId, v);
        });
      }}
      className={`w-full min-w-[84px] rounded-full border px-2 py-1 text-[11px] font-semibold outline-none ${l.cls}`}
    >
      {Object.entries(LEVELS).map(([k, x]) => (
        <option key={k} value={k}>{x.label}</option>
      ))}
    </select>
  );
}
