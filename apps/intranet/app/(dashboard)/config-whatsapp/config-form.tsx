"use client";

import { useState } from "react";

export function ConfigForm() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    const formData = new FormData(e.currentTarget);
    const whatsappNumber = formData.get("whatsapp_number") as string;

    try {
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "whatsapp_group", value: whatsappNumber }),
      });

      const data = await res.json();
      setMessage(data.ok ? "✓ Configuré" : `✗ ${data.error}`);
    } catch (e) {
      setMessage("✗ Erreur");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-6 rounded-2xl border border-ccr-cream/20 bg-ccr-cream/5 p-6">
      <div>
        <label className="block text-sm font-semibold text-ccr-cream mb-2">
          Numéro WhatsApp du groupe
        </label>
        <input
          type="tel"
          name="whatsapp_number"
          placeholder="+212 XXX XXX XXX"
          required
          className="w-full px-4 py-2 rounded-lg bg-ccr-ink/50 border border-ccr-cream/20 text-ccr-cream placeholder-ccr-cream/50"
        />
      </div>

      {message && (
        <div className={`p-3 rounded text-sm ${message.startsWith("✓") ? "bg-green-500/20 text-green-200" : "bg-red-500/20 text-red-200"}`}>
          {message}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-3 rounded-lg bg-ccr-gold font-semibold text-ccr-ink hover:bg-ccr-gold/90 disabled:opacity-50"
      >
        {loading ? "⟳ Sauvegarde..." : "Sauvegarder"}
      </button>
    </form>
  );
}
