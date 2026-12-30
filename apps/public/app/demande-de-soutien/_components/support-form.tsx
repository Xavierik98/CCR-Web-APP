"use client";

import { CheckedField } from "@ccr/ui/src/checked-field";
import { QuartierField } from "@ccr/ui/src/quartier-field";
import { useRef, useState } from "react";
import { FoodIcon } from "./food-icon";

const BESOINS = ["Riz", "Huile", "Sucre", "Farine", "Semoule", "Spaghetti", "Tomate (concentré)", "Lait"];
const ETAPES = ["De quoi avez-vous besoin\u00a0?", "Pour combien de personnes\u00a0?", "Où vous joindre\u00a0?"];

const field =
  "mt-1 w-full rounded-2xl border border-ccr-ink/15 bg-ccr-cream/70 px-4 py-3.5 text-base outline-none transition focus:border-ccr-magenta focus:bg-white focus:ring-4 focus:ring-ccr-magenta/15";

// Demande de soutien en trois petites étapes : le besoin, le foyer, puis les
// coordonnées. Les réponses restent en place quand on revient en arrière. La
// demande arrive dans l'intranet, rubrique Accompagnement social.
export function SupportForm({ endpoint }: { endpoint: string }) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [step, setStep] = useState(0);
  const [size, setSize] = useState(0);
  const card = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  const go = (n: number) => {
    setStep(n);
    // Le titre de l'étape est lu, et le haut de la carte reste visible.
    requestAnimationFrame(() => {
      title.current?.focus({ preventScroll: true });
      if ((card.current?.getBoundingClientRect().top ?? 0) < 0) card.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    });
  };

  const shell = "overflow-hidden rounded-[2rem] bg-white shadow-[0_40px_90px_-45px_rgba(32,28,22,0.55)] ring-1 ring-ccr-ink/[0.06]";

  if (state === "done") {
    return (
      <div className={`${shell} p-8 text-center sm:p-12`} role="status">
        <svg viewBox="0 0 64 64" className="mx-auto h-20 w-20" fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M32 54S9 41 9 25a12 12 0 0 1 23-5 12 12 0 0 1 23 5c0 16-23 29-23 29z" fill="#DA2979" fillOpacity=".12" stroke="#DA2979" />
          <path d="M22 31l7 7 14-15" stroke="#201C16" />
        </svg>
        <h2 className="mt-4 font-display text-3xl font-black">Demande bien reçue</h2>
        <p className="mx-auto mt-3 max-w-sm text-ccr-ink/75">
          L&rsquo;équipe sociale de la communauté vous recontactera rapidement au numéro indiqué. Que Dieu vous bénisse.
        </p>
      </div>
    );
  }

  return (
    <div ref={card} className={`${shell} scroll-mt-28`}>
      <div aria-hidden="true" className="h-2 bg-ccr-ink/[0.07]">
        <span className="block h-full origin-left bg-ccr-spectrum transition-transform duration-500 ease-out" style={{ transform: `scaleX(${(step + 1) / ETAPES.length})` }} />
      </div>
      <form
        className="p-5 sm:p-9"
        onSubmit={async (e) => {
          e.preventDefault();
          // « Entrée » au clavier avant la dernière étape : on avance seulement.
          if (step < ETAPES.length - 1) return go(step + 1);
          const fd = new FormData(e.currentTarget);
          setState("sending");
          setError("");
          try {
            const res = await fetch(endpoint, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                lastName: fd.get("lastName"),
                firstName: fd.get("firstName"),
                phone: fd.get("phone"),
                email: fd.get("email"),
                neighborhood: fd.get("neighborhood"),
                householdSize: fd.get("householdSize"),
                needs: [...fd.getAll("needs"), ...String(fd.get("autre") ?? "").split(",").map((s) => s.trim()).filter(Boolean)],
                message: fd.get("message"),
                site_web: fd.get("site_web"),
              }),
            });
            const data = await res.json().catch(() => ({}));
            if (res.ok && data.ok) setState("done");
            else {
              setState("error");
              setError(data.erreur ?? "L'envoi n'a pas abouti. Réessayez dans un instant.");
            }
          } catch {
            setState("error");
            setError("L'envoi n'a pas abouti. Vérifiez votre connexion et réessayez.");
          }
        }}
        noValidate={step < ETAPES.length - 1}
      >
        <input type="text" name="site_web" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
        <p className="text-sm font-bold text-ccr-magenta">Étape {step + 1} sur {ETAPES.length}</p>
        <h2 ref={title} tabIndex={-1} className="mt-1 font-display text-2xl font-black leading-tight outline-none sm:text-4xl">{ETAPES[step]}</h2>

        <fieldset hidden={step !== 0} className="aide-etape mt-6">
          <legend className="sr-only">Denrées souhaitées</legend>
          <div className="grid grid-cols-2 gap-2.5 min-[420px]:grid-cols-4 sm:gap-3">
            {BESOINS.map((b) => (
              <label key={b} className="cursor-pointer">
                <input type="checkbox" name="needs" value={b} className="peer sr-only" />
                <span className="relative flex h-full min-h-[7rem] flex-col items-center justify-center gap-2 rounded-3xl border-2 border-ccr-ink/10 bg-ccr-cream/60 p-3 text-center text-sm font-semibold leading-tight transition-all duration-200 hover:border-ccr-magenta/40 peer-checked:-translate-y-0.5 peer-checked:border-ccr-magenta peer-checked:bg-ccr-magenta peer-checked:text-white peer-checked:shadow-lg peer-checked:shadow-ccr-magenta/25 peer-focus-visible:ring-4 peer-focus-visible:ring-ccr-magenta/30">
                  <FoodIcon name={b} className="h-11 w-11" />
                  {b === "Tomate (concentré)" ? "Tomate" : b}
                </span>
              </label>
            ))}
          </div>
          <label className="mt-5 block">
            <span className="text-sm font-semibold">Autre chose</span>
            <input name="autre" placeholder="Couches, lait pour bébé…" className={field} />
          </label>
        </fieldset>

        <fieldset hidden={step !== 1} className="aide-etape mt-6">
          <legend className="sr-only">Votre foyer</legend>
          <input type="hidden" name="householdSize" value={size || ""} />
          <div className="flex items-center justify-between gap-4 rounded-3xl bg-ccr-cream p-4 sm:p-5">
            <button type="button" onClick={() => setSize((n) => Math.max(0, n - 1))} disabled={size === 0} aria-label="Une personne de moins" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-3xl font-bold leading-none shadow-md transition-transform active:scale-95 disabled:opacity-40">&minus;</button>
            <p className="text-center" aria-live="polite">
              <span className="block font-display text-6xl font-black leading-none text-ccr-magenta [font-variant-numeric:lining-nums]">{size === 0 ? "?" : size === 10 ? "10+" : size}</span>
              <span className="mt-1 block text-sm font-semibold">{size === 0 ? "Vous pouvez ne pas préciser" : size === 1 ? "personne au foyer" : "personnes au foyer"}</span>
            </p>
            <button type="button" onClick={() => setSize((n) => Math.min(10, n + 1))} disabled={size === 10} aria-label="Une personne de plus" className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-ccr-magenta text-3xl font-bold leading-none text-white shadow-md transition-transform active:scale-95 disabled:opacity-40">+</button>
          </div>
          <label className="mt-5 block">
            <span className="text-sm font-semibold">Votre quartier</span>
            <QuartierField className={field} />
          </label>
          <label className="mt-5 block">
            <span className="text-sm font-semibold">Un mot sur votre situation (facultatif)</span>
            <textarea name="message" rows={3} className={field} />
          </label>
        </fieldset>

        <fieldset hidden={step !== 2} className="aide-etape mt-6">
          <legend className="sr-only">Vos coordonnées</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <CheckedField kind="name" label="Prénom(s)" name="firstName" autoComplete="given-name" hint="" inputClassName={field} />
            <CheckedField kind="name" label="Nom(s)" name="lastName" autoComplete="family-name" hint="" inputClassName={field} />
            <CheckedField kind="phone" label="Téléphone (WhatsApp)" name="phone" autoComplete="tel" hint="" inputClassName={field} />
            <CheckedField kind="email" label="E-mail (facultatif)" name="email" autoComplete="email" required={false} hint="" inputClassName={field} />
          </div>
        </fieldset>

        {state === "error" ? <p role="alert" className="mt-5 rounded-2xl bg-ccr-magenta/10 p-4 text-sm font-semibold text-ccr-magenta">{error}</p> : null}

        <div className="mt-7 flex items-center gap-3">
          {step > 0 ? (
            <button type="button" onClick={() => go(step - 1)} className="rounded-full border-2 border-ccr-ink/15 px-5 py-3.5 text-sm font-bold transition-colors hover:border-ccr-ink">Retour</button>
          ) : null}
          <button type="submit" disabled={state === "sending"} className="flex-1 rounded-full bg-ccr-ink px-6 py-4 text-sm font-bold text-ccr-cream transition-colors hover:bg-ccr-magenta disabled:opacity-60">
            {state === "sending" ? "Envoi…" : step < ETAPES.length - 1 ? "Continuer" : "Envoyer ma demande"}
          </button>
        </div>
      </form>
    </div>
  );
}
