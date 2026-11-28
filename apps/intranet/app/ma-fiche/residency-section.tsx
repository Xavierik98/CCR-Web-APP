"use client";

import { useState } from "react";
import { RESIDENCY_DOCUMENTS } from "@/lib/residency";
import { RESIDENCY_LABELS } from "@/lib/labels";

const field = "mt-1 w-full rounded-xl border border-ccr-ink/15 bg-white px-4 py-3 text-sm outline-none focus:border-ccr-gold focus:ring-2 focus:ring-ccr-gold/30";

export function ResidencySection() {
  const [status, setStatus] = useState<string>("");
  const [expiry, setExpiry] = useState<string>("");
  const [cardNumber, setCardNumber] = useState<string>("");
  const [daysRemaining, setDaysRemaining] = useState<number | null>(null);

  const isValid = status === "VALID";
  const isInProgress = status === "IN_PROGRESS";
  const showDocuments = status === "" || !isValid;
  const showDetails = status !== "" && status !== "NEVER_HAD";

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newStatus = e.target.value;
    setStatus(newStatus);
    setExpiry("");
    setCardNumber("");
    setDaysRemaining(null);
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const date = e.target.value;
    setExpiry(date);

    if (date) {
      const expiryDate = new Date(date);
      const today = new Date();
      const diff = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      setDaysRemaining(diff);
    }
  };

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

      <label className="mt-3 block">
        <span className="text-sm font-semibold">Ma situation</span>
        <select
          name="residencyStatus"
          className={field}
          value={status}
          onChange={handleStatusChange}
        >
          <option value="">Je ne souhaite pas répondre</option>
          {Object.entries(RESIDENCY_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </label>

      {/* Détails selon le statut */}
      {showDetails && (
        <div className="mt-4 rounded-xl border border-ccr-gold/20 bg-ccr-gold/5 p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-semibold">
                {isValid ? "Date d'expiration de la carte" : isInProgress ? "Date de réception du récépissé" : "Date d'expiration"}
              </span>
              <input
                type="date"
                name="residencyExpiry"
                value={expiry}
                onChange={handleExpiryChange}
                className={field}
              />
            </label>

            {isValid && (
              <label className="block">
                <span className="text-sm font-semibold">Numéro de la carte</span>
                <input
                  type="text"
                  name="cardNumber"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  placeholder="Ex. ABC123456"
                  className={field}
                />
              </label>
            )}
          </div>

          {daysRemaining !== null && (
            <div className={`mt-3 rounded-lg p-3 ${
              isValid
                ? daysRemaining < 45 ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"
                : isInProgress
                ? daysRemaining <= 30 ? "bg-orange-50 text-orange-700" : "bg-blue-50 text-blue-700"
                : "bg-red-50 text-red-700"
            }`}>
              <p className="text-xs font-semibold">
                {isValid && daysRemaining < 0
                  ? `⚠️ Carte expirée depuis ${Math.abs(daysRemaining)} jours`
                  : isValid && daysRemaining < 45
                  ? `⚠️ Expire dans ${daysRemaining} jours`
                  : isValid
                  ? `✓ Carte valide pour ${daysRemaining} jours`
                  : isInProgress && daysRemaining <= 30
                  ? `🚨 Préparer dossier carte de séjour (délai environ 30 jours)`
                  : isInProgress
                  ? `ℹ️ Récépissé reçu - relancer après 30 jours`
                  : ""}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Documents manquants - visible seulement si pas valide */}
      {showDocuments && (
        <div className="mt-4">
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
      )}

      {/* Note de procédure */}
      <label className="mt-4 block">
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
