"use client";

import { useState } from "react";

export function UpdateForm() {
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    department: "",
    whatsappNumber: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.currentTarget;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/update-member", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Erreur lors de la mise à jour");
        return;
      }

      setSuccess(true);
      setForm({ firstName: "", lastName: "", email: "", phone: "", department: "", whatsappNumber: "" });

      setTimeout(() => setSuccess(false), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur réseau");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="rounded-2xl border border-green-500/30 bg-green-500/10 p-6 text-center backdrop-blur">
        <div className="mb-3 inline-block rounded-full bg-green-500/20 p-3">
          <svg className="h-6 w-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <p className="font-semibold text-green-200">Mise à jour réussie!</p>
        <p className="mt-1 text-sm text-green-200/70">Merci, vos infos ont bien été enregistrées.</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-ccr-cream/10 bg-ccr-cream/5 p-6 backdrop-blur">
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <input
          type="text"
          name="firstName"
          placeholder="Prénom"
          value={form.firstName}
          onChange={handleChange}
          required
          className="rounded-lg border border-ccr-cream/20 bg-ccr-cream/5 px-3 py-2.5 text-ccr-cream placeholder-ccr-cream/40 focus:border-ccr-gold focus:outline-none focus:ring-1 focus:ring-ccr-gold/50"
        />
        <input
          type="text"
          name="lastName"
          placeholder="Nom"
          value={form.lastName}
          onChange={handleChange}
          required
          className="rounded-lg border border-ccr-cream/20 bg-ccr-cream/5 px-3 py-2.5 text-ccr-cream placeholder-ccr-cream/40 focus:border-ccr-gold focus:outline-none focus:ring-1 focus:ring-ccr-gold/50"
        />
      </div>

      <input
        type="email"
        name="email"
        placeholder="E-mail"
        value={form.email}
        onChange={handleChange}
        className="w-full rounded-lg border border-ccr-cream/20 bg-ccr-cream/5 px-3 py-2.5 text-ccr-cream placeholder-ccr-cream/40 focus:border-ccr-gold focus:outline-none focus:ring-1 focus:ring-ccr-gold/50"
      />

      <input
        type="tel"
        name="phone"
        placeholder="Téléphone"
        value={form.phone}
        onChange={handleChange}
        className="w-full rounded-lg border border-ccr-cream/20 bg-ccr-cream/5 px-3 py-2.5 text-ccr-cream placeholder-ccr-cream/40 focus:border-ccr-gold focus:outline-none focus:ring-1 focus:ring-ccr-gold/50"
      />

      <select
        name="department"
        value={form.department}
        onChange={handleChange}
        className="w-full rounded-lg border border-ccr-cream/20 bg-ccr-cream/5 px-3 py-2.5 text-ccr-cream placeholder-ccr-cream/40 focus:border-ccr-gold focus:outline-none focus:ring-1 focus:ring-ccr-gold/50"
      >
        <option value="">Sélectionnez un département</option>
        <option value="louange">Louange</option>
        <option value="communication">Communication & Digital</option>
        <option value="finances">Finances</option>
        <option value="social">Social</option>
        <option value="ordre">Service d'ordre</option>
        <option value="autre">Autre</option>
      </select>

      <input
        type="tel"
        name="whatsappNumber"
        placeholder="Numéro WhatsApp du groupe (optionnel)"
        value={form.whatsappNumber}
        onChange={handleChange}
        className="w-full rounded-lg border border-ccr-cream/20 bg-ccr-cream/5 px-3 py-2.5 text-ccr-cream placeholder-ccr-cream/40 focus:border-ccr-gold focus:outline-none focus:ring-1 focus:ring-ccr-gold/50"
      />

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-gradient-to-r from-ccr-gold to-ccr-gold/80 py-3 font-semibold text-ccr-ink transition-all active:scale-95 disabled:opacity-50"
      >
        {loading ? "Envoi..." : "Envoyer"}
      </button>
    </form>
  );
}
