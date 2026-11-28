"use client";

import { useState } from "react";
import { RESIDENCY_DOCUMENTS } from "@/lib/residency";
import { RESIDENCY_LABELS } from "@/lib/labels";

const field = "mt-1 w-full rounded-xl border border-ccr-ink/15 bg-white px-4 py-3 text-sm outline-none focus:border-ccr-gold focus:ring-2 focus:ring-ccr-gold/30";

export function ResidencySection() {
  const [status, setStatus] = useState<string>("");
  const isValid = status === "VALID";

  return (
    <details className="group rounded-2xl border border-ccr-ink/10 p-4">
      <summary className="cursor-pointer list-none text-sm font-semibold">
        3. Titre de séjour <span className="font-normal text-ccr-ink/50">(facultatif et confidentiel)</span>
        <span className="ml-1 text-ccr-ink/40 group-open:hidden">▸</span>
      </summary>

      <p className="mt-2 text-xs text-ccr-ink/60">
        Pour signaler une procédure en cours, une carte expirée ou des documents manquants. Seuls les
        responsables des dossiers de séjour de l&rsquo;église voient ces informations, pour vous accompagner.
      </p>

      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-semibold">Ma situation</span>
          <select
            name="residencyStatus"
            className={field}
            defaultValue=""
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="">Je ne souhaite pas répondre</option>
            {Object.entries(RESIDENCY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </label>

        {/* Afficher les autres champs que si la carte est valide */}
        {isValid && (
          <label className="block">
            <span className="text-sm font-semibold">Date d&rsquo;expiration (carte ou récépissé)</span>
            <input name="residencyExpiry" type="date" className={field} />
          </label>
        )}
      </div>

      {/* Documents manquants - visible seulement si pas valide ou pas sélectionné */}
      {status === "" || !isValid ? (
        <div className="mt-3">
          <p className="text-sm font-semibold">Documents qui me manquent</p>
          <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {RESIDENCY_DOCUMENTS.map((d) => (
              <label key={d} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="residencyMissing" value={d} className="h-4 w-4 accent-ccr-gold" />
                {d}
              </label>
            ))}
          </div>
        </div>
      ) : (
        /* Si valide, montrer que c'est rempli automatiquement */
        <div className="mt-3 rounded-lg bg-green-50 p-3">
          <p className="text-xs text-green-700">
            Vous avez déclaré avoir une carte valide. Les documents ne sont plus visibles.
          </p>
        </div>
      )}

      {/* Note de procédure - toujours affichée */}
      <label className="mt-3 block">
        <span className="text-sm font-semibold">Où en est ma procédure ?</span>
        <textarea
          name="residencyNote"
          rows={2}
          className={field}
          placeholder="Ex. dossier déposé en septembre, pas de réponse depuis"
        />
      </label>
    </details>
  );
}
