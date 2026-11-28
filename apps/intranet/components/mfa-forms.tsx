"use client";

import { createBrowserClient } from "@supabase/ssr";
import { useEffect, useMemo, useState } from "react";

function client(url: string, key: string) {
  return createBrowserClient(url, key);
}

const codeInput =
  "w-full rounded-xl border border-ccr-ink/15 bg-white px-4 py-3 text-center font-display text-2xl tracking-[0.5em] outline-none focus:border-ccr-gold focus:ring-2 focus:ring-ccr-gold/30";

// Première fois : l'application d'authentification (Google Authenticator,
// Microsoft Authenticator, 2FAS…) scanne le QR code, puis on saisit le code.
export function MfaEnroll({ url, anonKey }: { url: string; anonKey: string }) {
  const supabase = useMemo(() => client(url, anonKey), [url, anonKey]);
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      // Les enregistrements commencés mais jamais confirmés sont retirés.
      const { data: list } = await supabase.auth.mfa.listFactors();
      for (const f of list?.all ?? []) {
        if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      const { data, error: err } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `CCR Famille ${new Date().toISOString().slice(0, 16)}` });
      if (err || !data) {
        setError(err?.message ?? "Activation impossible pour le moment.");
        return;
      }
      setFactorId(data.id);
      setQr(data.totp.qr_code);
      setSecret(data.totp.secret);
    })();
  }, [supabase]);

  async function confirm(e: React.FormEvent) {
    e.preventDefault();
    if (!factorId) return;
    setBusy(true);
    setError("");
    const { error: err } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.replace(/\s/g, "") });
    if (err) {
      setBusy(false);
      setError("Code incorrect ou expiré. Saisissez le code affiché maintenant dans l'application.");
      return;
    }
    window.location.href = "/tableau-de-bord";
  }

  return (
    <div>
      <ol className="space-y-1.5 text-sm text-ccr-ink/80">
        <li>1. Installez une application d&rsquo;authentification (Google Authenticator, Microsoft Authenticator ou 2FAS).</li>
        <li>2. Scannez ce QR code avec l&rsquo;application.</li>
        <li>3. Saisissez le code à 6 chiffres qu&rsquo;elle affiche.</li>
      </ol>
      <div className="mt-4 flex justify-center rounded-xl bg-white p-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {qr ? <img src={qr} alt="QR code à scanner" className="h-48 w-48" /> : <p className="py-16 text-sm text-ccr-ink/50">Préparation du QR code…</p>}
      </div>
      {secret ? (
        <p className="mt-2 break-all text-center text-xs text-ccr-ink/50">
          Sans appareil photo, saisissez cette clé dans l&rsquo;application : <span className="font-mono text-ccr-ink">{secret}</span>
        </p>
      ) : null}
      <form onSubmit={confirm} className="mt-4 space-y-3">
        <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={7} placeholder="000000" className={codeInput} required />
        {error ? <p className="rounded-lg bg-ccr-magenta/10 p-3 text-sm text-ccr-magenta">{error}</p> : null}
        <button type="submit" disabled={busy || !factorId} className="w-full rounded-full bg-ccr-gold px-6 py-3 text-sm font-semibold text-ccr-ink hover:bg-ccr-gold-light disabled:opacity-60">
          {busy ? "Vérification…" : "Activer la double authentification"}
        </button>
      </form>
    </div>
  );
}

// Connexions suivantes : saisir le code de l'application.
export function MfaVerify({ url, anonKey }: { url: string; anonKey: string }) {
  const supabase = useMemo(() => client(url, anonKey), [url, anonKey]);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { data } = await supabase.auth.mfa.listFactors();
    const factor = data?.totp.find((f) => f.status === "verified");
    if (!factor) {
      window.location.href = "/securite/activer";
      return;
    }
    const { error: err } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.replace(/\s/g, "") });
    if (err) {
      setBusy(false);
      setError("Code incorrect ou expiré. Saisissez le code affiché maintenant dans l'application.");
      return;
    }
    window.location.href = "/tableau-de-bord";
  }

  return (
    <form onSubmit={verify} className="space-y-3">
      <p className="text-sm text-ccr-ink/80">Saisissez le code à 6 chiffres affiché par votre application d&rsquo;authentification.</p>
      <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={7} placeholder="000000" className={codeInput} autoFocus required />
      {error ? <p className="rounded-lg bg-ccr-magenta/10 p-3 text-sm text-ccr-magenta">{error}</p> : null}
      <button type="submit" disabled={busy} className="w-full rounded-full bg-ccr-gold px-6 py-3 text-sm font-semibold text-ccr-ink hover:bg-ccr-gold-light disabled:opacity-60">
        {busy ? "Vérification…" : "Valider"}
      </button>
      <p className="text-center text-xs text-ccr-ink/50">Téléphone perdu ? Demandez au super administrateur de réinitialiser votre double authentification.</p>
    </form>
  );
}
