"use client";

import { useState } from "react";

// Code reçu par e-mail : six cases qui se dessinent une à une ; le vrai champ
// (transparent, posé dessus) garde le collage et le remplissage automatique.
export function OtpField({ length = 6 }: { length?: number }) {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const count = Math.max(length, value.length);
  return (
    <div className="relative">
      <div aria-hidden="true" className="flex justify-between gap-2">
        {Array.from({ length: count }).map((_, i) => {
          const ch = value[i];
          const current = focused && i === Math.min(value.length, count - 1);
          return (
            <span
              key={`${i}-${ch ?? ""}`}
              data-filled={ch ? "true" : "false"}
              style={{ animationDelay: ch ? "0ms" : `${i * 70}ms` }}
              className={`ccr-otp-box flex h-14 flex-1 items-center justify-center rounded-2xl font-display text-2xl font-black ring-1 transition-[box-shadow,background-color] ${
                ch ? "bg-white/[0.1] text-ccr-cream ring-ccr-gold-light/60" : current ? "bg-white/[0.08] ring-2 ring-ccr-gold-light" : "bg-white/[0.05] ring-white/15"
              }`}
            >
              {ch ?? (current ? <span className="h-6 w-[2px] animate-pulse rounded-full bg-ccr-gold-light" /> : null)}
            </span>
          );
        })}
      </div>
      <input
        name="code"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={10}
        required
        autoFocus
        aria-label="Code reçu par e-mail"
        value={value}
        onChange={(e) => setValue(e.target.value.replace(/\s/g, "").slice(0, 10))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent outline-none selection:bg-transparent"
      />
    </div>
  );
}
