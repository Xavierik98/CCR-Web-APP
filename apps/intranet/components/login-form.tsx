"use client";

import { browserSupportsWebAuthn, platformAuthenticatorIsAvailable, startAuthentication } from "@simplewebauthn/browser";
import { useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import { authButton, authInput, authLabel } from "./auth-card";
import { FaceScan, type ScanState } from "./face-scan";
import { Splash } from "./splash";

const REMEMBER_KEY = "ccr-faceid";
const remembered = () => {
  try {
    return localStorage.getItem(REMEMBER_KEY) === "1";
  } catch {
    return false;
  }
};

// Mot de passe : chaque caractère tombe comme une perle aux couleurs du logo,
// un fil arc-en-ciel s'allonge dessous. L'œil les change en lettres d'un geste ;
// à la validation, les perles ondulent le temps de la vérification.
const PEARLS = ["#4FB9ED", "#4174B6", "#DA2979", "#E06BA0", "#F2C94D", "#EF8F34"];
function PasswordField() {
  const [value, setValue] = useState("");
  const [shown, setShown] = useState(false);
  const [focused, setFocused] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { pending } = useFormStatus();
  // Rempli par le navigateur avant que la page soit prête : on reprend la valeur.
  useEffect(() => {
    if (input.current?.value) setValue(input.current.value);
  }, []);
  // Tant que la valeur n'est pas connue (remplissage automatique non confirmé),
  // les points du navigateur restent visibles : le champ ne paraît jamais vide.
  const dots = !shown && (value !== "" || focused);
  return (
    <label className="block">
      <span className={authLabel}>Mot de passe</span>
      <span className="relative mt-1.5 block">
        <input
          ref={input}
          name="password"
          type={shown ? "text" : "password"}
          required
          autoComplete="current-password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          className={`${authInput} !mt-0 pr-12 ${dots ? "auth-dots" : shown ? "ccr-reveal" : ""}`}
        />
        {dots ? (
          <span aria-hidden="true" className={`pointer-events-none absolute inset-y-0 left-4 right-12 flex items-center overflow-hidden ${value.length > 12 ? "gap-[4px]" : "gap-[7px]"} ${pending ? "ccr-pearls-wave" : ""}`}>
            {Array.from(value).slice(0, 24).map((_, i) => (
              <span key={i} className="ccr-pearl block h-[10px] w-[10px] shrink-0 rounded-full" style={{ "--c": PEARLS[i % PEARLS.length], "--i": i } as React.CSSProperties} />
            ))}
            {focused && !pending ? <span className="h-5 w-[2px] shrink-0 animate-pulse rounded-full bg-ccr-gold-light" /> : null}
          </span>
        ) : null}
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-5 bottom-0 h-[2px] overflow-hidden rounded-full">
          <span className={`block h-full origin-left rounded-full bg-ccr-spectrum transition-transform duration-500 ease-out ${pending ? "ccr-thread-run" : ""}`} style={{ transform: `scaleX(${Math.min(value.length / 12, 1)})` }} />
        </span>
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-xl text-ccr-cream/55 hover:bg-white/10 hover:text-ccr-cream"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {shown ? <path d="M4 4l16 16" /> : null}
          </svg>
        </button>
      </span>
    </label>
  );
}

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={authButton}>
      <span className={`inline-flex items-center justify-center gap-2 transition-opacity ${pending ? "opacity-0" : ""}`}>Continuer</span>
      {pending ? (
        <span className="absolute inset-0 flex items-center justify-center gap-2">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-ccr-ink/25 border-t-ccr-ink" />
          Vérification…
        </span>
      ) : null}
    </button>
  );
}

const SCAN_TEXT: Record<ScanState, string> = {
  scanning: "Regardez votre appareil…",
  processing: "Vérification…",
  success: "Reconnu",
  error: "Non reconnu",
};

export function LoginForm({ action }: { action: (formData: FormData) => Promise<void> }) {
  const [canFace, setCanFace] = useState(false);
  const [known, setKnown] = useState(false);
  const [scan, setScan] = useState<ScanState | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [splash, setSplash] = useState(false);
  const busy = useRef(false);

  useEffect(() => {
    setKnown(remembered());
    if (!browserSupportsWebAuthn()) return;
    platformAuthenticatorIsAvailable()
      .then(setCanFace)
      .catch(() => setCanFace(false));
  }, []);

  const faceLogin = async () => {
    if (busy.current) return;
    busy.current = true;
    setProblem(null);
    setScan("scanning");
    try {
      const res = await fetch("/api/passkey/login/options", { method: "POST" });
      const data = (await res.json()) as { ok: boolean; options?: Parameters<typeof startAuthentication>[0]["optionsJSON"]; erreur?: string };
      if (!data.ok || !data.options) throw new Error(data.erreur ?? "Service indisponible.");
      const response = await startAuthentication({ optionsJSON: data.options });
      setScan("processing");
      const check = await fetch("/api/passkey/login/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ response }) });
      const out = (await check.json()) as { ok: boolean; redirect?: string; erreur?: string; oubliee?: boolean };
      if (out.oubliee) {
        try {
          localStorage.removeItem(REMEMBER_KEY);
        } catch {}
        setKnown(false);
      }
      if (!out.ok) throw new Error(out.erreur ?? "Vérification refusée.");
      try {
        localStorage.setItem(REMEMBER_KEY, "1");
      } catch {}
      setScan("success");
      setTimeout(() => setSplash(true), 750);
      setTimeout(() => window.location.assign(out.redirect ?? "/tableau-de-bord"), 1900);
    } catch (e) {
      const name = (e as { name?: string }).name;
      // Annulé par la personne : on referme sans alarmer.
      if (name === "NotAllowedError" || name === "AbortError") {
        setScan(null);
        setProblem("Reconnaissance annulée. Vous pouvez réessayer ou utiliser votre mot de passe.");
      } else {
        setScan("error");
        setProblem(e instanceof Error && e.message ? e.message : "Reconnaissance impossible.");
      }
    } finally {
      busy.current = false;
    }
  };

  return (
    <>
      {canFace && known ? (
        <div className="mb-6">
          <button type="button" onClick={faceLogin} className="group flex w-full items-center gap-4 rounded-2xl bg-white/[0.07] p-3.5 text-left ring-1 ring-white/15 transition-colors hover:bg-white/[0.11]">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ccr-ink/60 ring-1 ring-white/10">
              <FaceScan state="scanning" size={34} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold">Se connecter avec Face ID</span>
              <span className="block text-xs text-ccr-cream/60">Ou l&rsquo;empreinte, ou le code de l&rsquo;appareil</span>
            </span>
            <span aria-hidden="true" className="text-ccr-gold-light transition-transform group-hover:translate-x-1">&rarr;</span>
          </button>
          <div className="mt-6 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.2em] text-ccr-cream/40">
            <span className="h-px flex-1 bg-white/10" />
            ou avec le mot de passe
            <span className="h-px flex-1 bg-white/10" />
          </div>
        </div>
      ) : null}

      {problem && !scan ? <p className="mb-4 rounded-2xl bg-ccr-magenta/[0.14] px-3.5 py-3 text-sm text-ccr-pink ring-1 ring-ccr-magenta/30">{problem}</p> : null}

      <form action={action} className="flex flex-col gap-4">
        <label className="block">
          <span className={authLabel}>Adresse e-mail</span>
          <input name="email" type="email" required autoComplete="username email" inputMode="email" className={authInput} />
        </label>
        <PasswordField />
        <div className="pt-1">
          <Submit />
        </div>
      </form>

      {canFace && !known ? (
        <button type="button" onClick={faceLogin} className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-ccr-cream/80 ring-1 ring-white/15 transition-colors hover:bg-white/[0.07] hover:text-ccr-cream">
          <FaceScan state="scanning" size={22} />
          Visage ou empreinte
        </button>
      ) : null}

      {/* Fenêtre de reconnaissance */}
      {scan ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ccr-ink/70 p-6 backdrop-blur-md" role="dialog" aria-modal="true" aria-label="Reconnaissance">
          <div className="ccr-rise glass-dark flex w-full max-w-[260px] flex-col items-center rounded-[28px] px-6 py-7 text-center text-ccr-cream">
            <FaceScan state={scan} />
            <p className="mt-4 text-sm font-bold" aria-live="polite">
              {SCAN_TEXT[scan]}
            </p>
            {scan === "error" ? (
              <>
                <p className="mt-1 text-xs text-ccr-cream/60">{problem}</p>
                <div className="mt-5 flex w-full flex-col gap-2">
                  <button type="button" onClick={faceLogin} className="rounded-2xl bg-gradient-to-r from-ccr-gold to-ccr-gold-light py-2.5 text-sm font-bold text-ccr-ink">
                    Réessayer
                  </button>
                  <button type="button" onClick={() => setScan(null)} className="rounded-2xl py-2 text-sm font-semibold text-ccr-cream/70 hover:text-ccr-cream">
                    Utiliser le mot de passe
                  </button>
                </div>
              </>
            ) : scan === "scanning" ? (
              <button type="button" onClick={() => setScan(null)} className="mt-4 text-xs font-semibold text-ccr-cream/55 hover:text-ccr-cream">
                Annuler
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
      {splash ? <Splash /> : null}
    </>
  );
}
