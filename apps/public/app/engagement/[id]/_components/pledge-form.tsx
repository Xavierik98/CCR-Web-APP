"use client";

import { CheckedField } from "@ccr/ui/src/checked-field";
import { useState } from "react";
import { FormSuccess, SiteForm } from "../../../_components/site-form";

const field =
  "mt-1 w-full rounded-xl border border-ccr-ink/15 bg-ccr-cream/60 px-3 py-2.5 text-sm outline-none transition sm:px-4 sm:py-3 focus:border-ccr-gold focus:bg-white focus:ring-2 focus:ring-ccr-gold/30";

export function PledgeForm({ id, mensuel, nom, montant }: { id: string; mensuel: boolean; nom: string; montant?: string }) {
  const [anonyme, setAnonyme] = useState(false);
  return (
    <SiteForm
      endpoint={`/api/engagement/${id}`}
      className="grid grid-cols-2 gap-x-3 gap-y-4 sm:gap-4"
      build={(fd) => ({
        lastName: fd.get("nom"),
        firstName: fd.get("prenom"),
        phone: fd.get("telephone"),
        email: fd.get("email"),
        amount: fd.get("montant"),
        message: fd.get("message"),
        anonymous: anonyme,
        site_web: fd.get("site_web"),
      })}
      success={
        <FormSuccess
          title="Merci pour votre engagement !"
          text={`Votre engagement pour « ${nom} » est bien enregistré. La trésorerie de la communauté pourra vous contacter sur WhatsApp${mensuel ? " chaque mois" : ""}.`}
        />
      }
    >
      <label className="col-span-full flex items-start gap-3 rounded-xl border border-ccr-ink/10 p-3">
        <input type="checkbox" checked={anonyme} onChange={(e) => setAnonyme(e.target.checked)} className="mt-0.5 h-5 w-5 accent-ccr-gold" />
        <span>
          <span className="block text-sm font-semibold">Rester anonyme</span>
          <span className="block text-xs text-ccr-ink/60">Votre nom n&rsquo;est pas demandé. Laissez un numéro seulement si vous souhaitez recevoir un rappel.</span>
        </span>
      </label>
      {anonyme ? (
        <CheckedField key="tel-anonyme" kind="phone" label="Téléphone pour le rappel" name="telephone" autoComplete="tel" required={false} hint="Facultatif" inputClassName={field} />
      ) : (
        <>
          <CheckedField kind="name" label="Nom(s)" name="nom" autoComplete="family-name" inputClassName={field} />
          <CheckedField kind="name" label="Prénom(s)" name="prenom" autoComplete="given-name" inputClassName={field} />
          <CheckedField kind="phone" label="Téléphone (WhatsApp)" name="telephone" autoComplete="tel" inputClassName={field} />
          <CheckedField kind="email" label="E-mail" name="email" autoComplete="email" required={false} hint="Facultatif" inputClassName={field} />
        </>
      )}
      <label className="col-span-full block">
        <span className="text-sm font-semibold">
          Montant {mensuel ? "par mois" : ""} (MAD)
        </span>
        <div className="relative">
          <input name="montant" defaultValue={montant} inputMode="decimal" placeholder="Ex. 200" className={`${field} pr-16`} />
          <span className="pointer-events-none absolute right-4 top-1/2 mt-0.5 -translate-y-1/2 text-sm font-semibold text-ccr-ink/50">MAD</span>
        </div>
        <span className="mt-1 block text-xs text-ccr-ink/50">Facultatif : laissez vide si vous préférez en parler avec la trésorerie.</span>
      </label>
      <label className="col-span-full block">
        <span className="text-sm font-semibold">Message</span>
        <textarea name="message" rows={2} className={field} />
        <span className="mt-1 block text-xs text-ccr-ink/50">Facultatif</span>
      </label>
    </SiteForm>
  );
}
