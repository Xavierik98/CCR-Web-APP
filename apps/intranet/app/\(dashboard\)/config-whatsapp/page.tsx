import { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { ConfigForm } from "./config-form";

export const metadata: Metadata = {
  title: "Config WhatsApp - CCR Famille",
};

export default async function ConfigPage() {
  const user = await requireUser();

  if (user.role !== "SUPER_ADMIN") {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-200">
        Accès réservé aux super administrateurs.
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-ccr-cream">Configuration WhatsApp</h1>
        <p className="mt-2 text-ccr-cream/70">
          Configurer les numéros de groupes WhatsApp pour les notifications automatiques
        </p>
      </div>

      <div className="space-y-6">
        {/* Instructions */}
        <div className="rounded-2xl border border-ccr-cream/20 bg-ccr-cream/5 p-6 backdrop-blur">
          <h2 className="mb-4 font-semibold text-ccr-cream">Instructions</h2>
          <ul className="space-y-2 text-sm text-ccr-cream/80">
            <li className="flex gap-3">
              <span className="text-ccr-gold">•</span>
              <span>Entrez le numéro WhatsApp du groupe (format: +212 XXX XXX XXX)</span>
            </li>
            <li className="flex gap-3">
              <span className="text-ccr-gold">•</span>
              <span>Les numéros sont chiffrés en base de données</span>
            </li>
            <li className="flex gap-3">
              <span className="text-ccr-gold">•</span>
              <span>Les notifications automatiques utiliseront ces groupes</span>
            </li>
          </ul>
        </div>

        {/* Form */}
        <ConfigForm />
      </div>
    </div>
  );
}
