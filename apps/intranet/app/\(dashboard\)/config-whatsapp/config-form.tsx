"use client";

import { useState } from "react";

const GROUPS = [
  { key: "whatsapp_group_louange", label: "Groupe Louange (Répétitions & Prière)" },
  { key: "whatsapp_group_ordre", label: "Groupe Service d'ordre (Nettoyage)" },
  { key: "whatsapp_group_prieres", label: "Groupe Prières (Lun-Ven minuit)" },
];

export function ConfigForm() {
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [values, setValues] = useState<Record<string, string>>({});

  const handleChange = (key: string, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } catch (err) {
      console.error("Erreur:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-ccr-cream/20 bg-ccr-cream/5 p-6 backdrop-blur">
      {saved && (
        <div className="rounded-xl border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-200">
          ✓ Configuration sauvegardée
        </div>
      )}

      {GROUPS.map(({ key, label }) => (
        <div key={key}>
          <label className="block text-sm font-medium text-ccr-cream mb-2">{label}</label>
          <input
            type="tel"
            placeholder="+212 XXX XXX XXX"
            value={values[key] || ""}
            onChange={(e) => handleChange(key, e.target.value)}
            className="w-full rounded-lg border border-ccr-cream/20 bg-ccr-cream/5 px-4 py-3 text-ccr-cream placeholder-ccr-cream/40 focus:border-ccr-gold focus:outline-none focus:ring-1 focus:ring-ccr-gold/50"
          />
        </div>
      ))}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-gradient-to-r from-ccr-gold to-ccr-gold/80 py-3 font-semibold text-ccr-ink transition-all active:scale-95 disabled:opacity-50"
      >
        {loading ? "Sauvegarde..." : "Sauvegarder"}
      </button>
    </form>
  );
}
