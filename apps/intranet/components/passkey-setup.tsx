"use client";

import { startRegistration } from "@simplewebauthn/browser";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { faceAvailable } from "@/lib/face-available";
import { FaceScan, type ScanState } from "./face-scan";

const REMEMBER_KEY = "ccr-faceid";
const DISMISS_KEY = "ccr-faceid-plus-tard";
const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {}
};

// Le téléphone choisit lui-même l'application qui garde la clé. Quand c'est
// Authenticator (ou un autre gestionnaire), elle s'ouvre à la place de Face ID :
// le site ne peut pas l'empêcher, il explique le réglage à changer.
function OtherAppHelp({ open }: { open: boolean }) {
  const [android, setAndroid] = useState(false);
  useEffect(() => setAndroid(/android/i.test(navigator.userAgent)), []);
  return (
    <details open={open} className="mt-4 rounded-2xl bg-ccr-gold/10 px-4 py-3 text-sm">
      <summary className="cursor-pointer font-semibold">Authenticator ou une autre application s&rsquo;ouvre à la place ?</summary>
      <p className="mt-2 text-ccr-ink/70">Votre téléphone est réglé pour confier ses clés à cette application. Changez ce réglage une seule fois :</p>
      {android ? (
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-ccr-ink/80">
          <li>Ouvrez les <b>Paramètres</b> du téléphone et cherchez « <b>clés d&rsquo;accès</b> » ou « mots de passe ».</li>
          <li>Comme service préféré, choisissez <b>Google</b> à la place d&rsquo;Authenticator.</li>
          <li>Revenez ici et touchez « Activer Face ID sur cet appareil » : l&rsquo;empreinte ou le visage est demandé.</li>
        </ol>
      ) : (
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-ccr-ink/80">
          <li>Ouvrez <b>Réglages</b>, puis <b>Général</b>, puis <b>Remplissage auto et mots de passe</b> (avant iOS 18 : Réglages, Mots de passe, Options).</li>
          <li>Activez <b>Mots de passe</b> (trousseau iCloud) et désactivez <b>Authenticator</b>.</li>
          <li>Revenez ici et touchez « Activer Face ID sur cet appareil » : Face ID est demandé.</li>
        </ol>
      )}
      <p className="mt-2 text-xs text-ccr-ink/70">Authenticator continue de fonctionner pour ses codes. Aucune photo n&rsquo;est prise : c&rsquo;est le visage déjà enregistré dans votre téléphone qui sert.</p>
    </details>
  );
}

// Activer Face ID (ou l'empreinte) sur cet appareil : la prochaine
// connexion se fera sans retaper le mot de passe. « card » : proposition sur
// le tableau de bord (masquable) ; « button » : page Sécurité.
export function PasskeySetup({ variant = "card" }: { variant?: "card" | "button" }) {
  const router = useRouter();
  const [supported, setSupported] = useState(false);
  const [hidden, setHidden] = useState(true);
  const [scan, setScan] = useState<ScanState | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [cancelled, setCancelled] = useState(false);

  useEffect(() => {
    faceAvailable()
      .then((ok) => {
        setSupported(ok);
        const later = Number(read(DISMISS_KEY) ?? 0);
        setHidden(variant === "card" && (read(REMEMBER_KEY) === "1" || Date.now() - later < 14 * 86400000));
      })
      .catch(() => setSupported(false));
  }, [variant]);

  const enroll = async () => {
    setMessage(null);
    setScan("scanning");
    try {
      const res = await fetch("/api/passkey/register/options", { method: "POST" });
      const data = (await res.json()) as { ok: boolean; options?: Parameters<typeof startRegistration>[0]["optionsJSON"]; erreur?: string };
      if (!data.ok || !data.options) throw new Error(data.erreur ?? "Service indisponible.");
      const response = await startRegistration({ optionsJSON: data.options });
      setScan("processing");
      const check = await fetch("/api/passkey/register/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ response }) });
      const out = (await check.json()) as { ok: boolean; erreur?: string };
      if (!out.ok) throw new Error(out.erreur ?? "Enregistrement refusé.");
      write(REMEMBER_KEY, "1");
      setScan("success");
      setTimeout(() => {
        setScan(null);
        setDone(true);
        setMessage("Face ID est activé sur cet appareil. À la prochaine connexion, il suffira de regarder votre appareil.");
        router.refresh();
      }, 1400);
    } catch (e) {
      const name = (e as { name?: string }).name;
      if (name === "NotAllowedError" || name === "AbortError") {
        setScan(null);
        setCancelled(true);
        setMessage("L'activation n'est pas allée au bout.");
      } else if (name === "InvalidStateError") {
        write(REMEMBER_KEY, "1");
        setScan(null);
        setDone(true);
        setMessage("Face ID est déjà activé sur cet appareil.");
      } else {
        setScan("error");
        setMessage(e instanceof Error ? e.message : "Activation impossible.");
        setTimeout(() => setScan(null), 1800);
      }
    }
  };

  if (!supported) {
    return variant === "button" ? <p className="text-sm text-ccr-ink/70">Cet appareil ou ce navigateur ne propose pas Face ID ni l&rsquo;empreinte. Il faut un iPhone avec iOS 16 ou plus, ou un Android 9 ou plus avec Chrome à jour, et ouvrir l&rsquo;intranet dans Safari ou Chrome, pas depuis WhatsApp. Le mot de passe fonctionne toujours.</p> : null;
  }
  if (hidden && variant === "card") return null;

  const overlay = scan ? (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-ccr-ink/60 p-6 backdrop-blur-md" role="dialog" aria-modal="true" aria-label="Activation de Face ID">
      <div className="ccr-rise glass-dark flex w-full max-w-[260px] flex-col items-center rounded-[28px] px-6 py-7 text-center text-ccr-cream">
        <FaceScan state={scan} />
        <p className="mt-4 text-sm font-bold" aria-live="polite">
          {scan === "scanning" ? "Acceptez la clé d'accès, puis regardez votre appareil" : scan === "processing" ? "Enregistrement…" : scan === "success" ? "Face ID activé" : "Échec"}
        </p>
        {scan === "error" && message ? <p className="mt-1 text-xs text-ccr-cream/60">{message}</p> : null}
      </div>
    </div>
  ) : null;

  if (variant === "button") {
    return (
      <div>
        <button type="button" onClick={enroll} className="inline-flex items-center gap-3 rounded-2xl bg-ccr-ink px-4 py-3 text-sm font-bold text-ccr-cream shadow-lg shadow-ccr-ink/20 transition-transform active:scale-[0.98]">
          <FaceScan state="scanning" size={26} />
          Activer Face ID sur cet appareil
        </button>
        {message && !scan ? <p className="mt-3 text-sm text-ccr-ink/70">{message}</p> : null}
        {done ? null : <OtherAppHelp key={String(cancelled)} open={cancelled} />}
        {overlay}
      </div>
    );
  }

  return (
    <div className="glass-dark relative mb-5 overflow-hidden rounded-3xl p-4 text-ccr-cream md:p-5">
      <span aria-hidden="true" className="ccr-sidebar-glow opacity-70" />
      <div className="relative grid grid-cols-[auto_1fr] items-center gap-4 md:grid-cols-[auto_1fr_auto]">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/[0.08] ring-1 ring-white/10">
          <FaceScan state="scanning" size={40} />
        </span>
        <div className="min-w-0">
          <p className="font-display text-lg font-bold">Connexion par Face ID</p>
          <p className="text-sm text-ccr-cream/70">{message ?? "Activez-la sur cet appareil : la prochaine fois, plus besoin de retaper votre mot de passe."}</p>
          {cancelled ? <Link href="/securite" className="text-sm font-semibold text-ccr-gold-light underline">Une autre application s&rsquo;est ouverte ? Voir la solution</Link> : null}
        </div>
        <div className={`col-span-2 items-center gap-2 md:col-span-1 ${done ? "hidden" : "flex"}`}>
          <button type="button" onClick={enroll} className="flex-1 rounded-2xl bg-gradient-to-r from-ccr-gold to-ccr-gold-light px-4 py-2.5 text-sm font-bold text-ccr-ink">
            Activer
          </button>
          <button
            type="button"
            onClick={() => {
              write(DISMISS_KEY, String(Date.now()));
              setHidden(true);
            }}
            className="rounded-2xl px-3 py-2.5 text-sm font-semibold text-ccr-cream/65 hover:text-ccr-cream"
          >
            Plus tard
          </button>
        </div>
      </div>
      {overlay}
    </div>
  );
}
