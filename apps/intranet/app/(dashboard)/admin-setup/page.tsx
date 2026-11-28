import { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { AdminSetupPanel } from "./admin-setup-panel";

export const metadata: Metadata = {
  title: "Admin Setup - CCR Famille",
};

export default async function AdminSetupPage() {
  const user = await requireUser();

  if (user.role !== "SUPER_ADMIN") {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-200">
        Accès réservé aux super administrateurs.
      </div>
    );
  }

  return (
    <div className="max-w-4xl">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-ccr-cream">Configuration Système</h1>
        <p className="mt-2 text-ccr-cream/70">
          Tableau de bord pour configurer et vérifier tous les éléments critiques
        </p>
      </div>

      <AdminSetupPanel />
    </div>
  );
}
