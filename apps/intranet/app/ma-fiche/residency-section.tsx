"use client";

import { useState } from "react";
import { RESIDENCY_DOCUMENTS } from "@/lib/residency";
import { RESIDENCY_LABELS } from "@/lib/labels";

const field = "mt-1.5 w-full rounded-2xl border border-ccr-ink/10 bg-white px-4 py-3 text-base outline-none transition focus:border-ccr-gold focus:ring-2 focus:ring-ccr-gold/30 sm:text-sm";

const statusColors: Record<string, { bg: string; border: string; mainBg: string }> = {
  VALID: { bg: "bg-emerald-50", border: "border-emerald-200", mainBg: "bg-emerald-50 border-emerald-300" },
  IN_PROGRESS: { bg: "bg-amber-50", border: "border-amber-200", mainBg: "bg-amber-50 border-amber-300" },
  EXPIRED: { bg: "bg-red-50", border: "border-red-200", mainBg: "bg-red-50 border-red-300" },
  DEROGATION: { bg: "bg-orange-50", border: "border-orange-200", mainBg: "bg-orange-50 border-orange-300" },
  NEVER_HAD: { bg: "bg-slate-50", border: "border-slate-200", mainBg: "bg-slate-50 border-slate-300" },
};

export function ResidencySection() {
  const [status, setStatus] = useState<string>("");
  const [expiry, setExpiry] = useState<string>("");
  const [cardNumber, setCardNumber] = useState<string>("");

  const isValid = status === "VALID";
  const isInProgress = status === "IN_PROGRESS";
  const isDerogation = status === "DEROGATION";
  const showDocuments = status !== "" && !isValid;
  const showDetails = status !== "" && status !== "NEVER_HAD";

  const handleStatusChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setStatus(e.target.value);
    setExpiry("");
    setCardNumber("");
  };

  const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setExpiry(e.target.value);
  };

  const colors = statusColors[status] || statusColors.NEVER_HAD;

  return (
    <div className={`rounded-2xl border p-4 transition-colors ${status ? colors.mainBg : "border-ccr-ink/10 bg-ccr-cream/60"}`}>
      <label className="block">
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
          <option value="DEROGATION">En attente de dérogation</option>
        </select>
      </label>

      {showDetails && (
        <div className={`mt-4 rounded-2xl border ${colors.border} ${colors.bg} p-4`}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-sm font-semibold">
                {isValid ? "Date d'expiration" : isInProgress ? "Date réception récépissé" : isDerogation ? "Date limite" : "Date"}
              </span>
              <input type="date" name="residencyExpiry" value={expiry} onChange={handleExpiryChange} className={field} />
            </label>
            {isValid && (
              <label className="block">
                <span className="text-sm font-semibold">Numéro carte</span>
                <input type="text" name="cardNumber" value={cardNumber} onChange={(e) => setCardNumber(e.target.value)} placeholder="ABC123456" className={field} />
              </label>
            )}
          </div>
        </div>
      )}

      {showDocuments && (
        <div className="mt-4">
          <p className="text-sm font-semibold">Documents manquants</p>
          <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {RESIDENCY_DOCUMENTS.map((d) => (
              <label key={d} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="residencyMissing" value={d} className="accent-ccr-gold" />
                {d}
              </label>
            ))}
          </div>
        </div>
      )}

      {status ? (
        <label className="mt-4 block">
          <span className="text-sm font-semibold">Précisions sur la procédure</span>
          <textarea name="residencyNote" rows={2} className={field} />
        </label>
      ) : null}
    </div>
  );
}
