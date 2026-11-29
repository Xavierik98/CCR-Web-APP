"use client";

import { useState } from "react";
import { RESIDENCY_DOCUMENTS } from "@/lib/residency";
import { RESIDENCY_LABELS } from "@/lib/labels";

const field = "mt-1 w-full rounded-2xl border border-white/40 bg-white/70 backdrop-blur-md px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:border-ccr-gold focus:ring-2 focus:ring-ccr-gold/40 focus:bg-white/90 shadow-sm hover:shadow-md";

const statusColors = {
  VALID: { bg: "bg-emerald-50", border: "border-emerald-200", text: "text-emerald-700" },
  IN_PROGRESS: { bg: "bg-blue-50", border: "border-blue-200", text: "text-blue-700" },
  EXPIRED: { bg: "bg-red-50", border: "border-red-200", text: "text-red-700" },
  DEROGATION: { bg: "bg-orange-50", border: "border-orange-200", text: "text-orange-700" },
  NEVER_HAD: { bg: "bg-slate-50", border: "border-slate-200", text: "text-slate-700" },
};

export function ResidencySection() {
  const [status, setStatus] = useState<string>("");
  const [expiry, setExpiry] = useState<string>("");
  const [cardNumber, setCardNumber] = useState<string>("");
  const [daysRemaining, setDaysRemaining] = useState<number | null>(null);

  const isValid = status === "VALID";
  const isInProgress = status === "IN_PROGRESS";
  const isDerogation = status === "DEROGATION";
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

  const colors = statusColors[status as keyof typeof statusColors] || statusColors.NEVER_HAD;

  return (
    <details className="group rounded-3xl bg-white/60 backdrop-blur-xl border border-white/40 p-4 shadow-sm hover:shadow-md transition-all">
      <summary className="cursor-pointer list-none text-sm font-semibold">
        3. Titre de séjour <span className="font-normal text-slate-500">(facultatif et confidentiel)</span>
        <span className="ml-1 text-slate-400 group-open:hidden">▸</span>
      </summary>

      <p className="mt-2 text-xs text-slate-500">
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
          <option value="DEROGATION">En attente de dérogation (délai dépassé)</option>
        </select>
      </label>

      {/* Détails selon le statut */}
      {showDetails && (
        <div className={`mt-4 rounded-2xl border ${colors.border} ${colors.bg} p-4 transition-colors`}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-semibold">
                {isValid ? "Date d'expiration de la carte" : isInProgress ? "Date de réception du récépissé" : isDerogation ? "Date limite dépassée" : "Date d'expiration"}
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
            <div className={`mt-3 rounded-lg p-3 ${colors.bg} ${colors.text} font-semibold text-xs`}>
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
                : isDerogation
                ? `🔔 Contacter l'administration pour dérogation`
                : ""}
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
