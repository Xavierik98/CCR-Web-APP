"use client";

import { useState } from "react";

type SetupStep = "database" | "cleanup" | "members" | "events" | "config";

interface StepStatus {
  name: string;
  description: string;
  status: "pending" | "done" | "checking";
  action: string;
  endpoint: string;
}

const STEPS: Record<SetupStep, StepStatus> = {
  database: { name: "Migration Base", description: "Créer DepartmentEvent et Config", status: "pending", action: "Vérifier", endpoint: "/api/admin/setup-database" },
  cleanup: { name: "Nettoyage", description: "Supprimer mauvais départements", status: "pending", action: "Nettoyer", endpoint: "/api/admin/cleanup-departments" },
  members: { name: "Données", description: "Créer Divin BOBOZE", status: "pending", action: "Créer", endpoint: "/api/admin/setup-database" },
  events: { name: "Événements", description: "Créer répétitions, prières", status: "pending", action: "Créer", endpoint: "/api/admin/setup-database" },
  config: { name: "WhatsApp", description: "Configurer numéros groupes", status: "pending", action: "Configurer", endpoint: "/config-whatsapp" },
};

export function AdminSetupPanel() {
  const [steps, setSteps] = useState<Record<SetupStep, StepStatus>>(STEPS);
  const [loading, setLoading] = useState<SetupStep | null>(null);

  const checkOrRun = async (stepKey: SetupStep) => {
    setLoading(stepKey);
    try {
      const res = await fetch(steps[stepKey].endpoint, { method: "POST" });
      const data = await res.json();
      setSteps((p) => ({ ...p, [stepKey]: { ...p[stepKey], status: data.ok ? "done" : "pending" } }));
    } catch (e) {
      console.error("Error:", e);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="space-y-4">
      {(Object.entries(steps) as Array<[SetupStep, StepStatus]>).map(([key, step]) => (
        <div key={key} className="rounded-2xl border border-ccr-cream/20 bg-ccr-cream/5 p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h3 className="font-semibold text-ccr-cream">{step.name}</h3>
                <span className={`px-2 py-1 rounded text-xs font-bold ${step.status === "done" ? "bg-green-500/20 text-green-200" : "bg-gray-500/20 text-gray-200"}`}>
                  {step.status === "done" ? "✓" : "○"}
                </span>
              </div>
              <p className="text-sm text-ccr-cream/70">{step.description}</p>
            </div>
            {key === "config" ? (
              <a href={step.endpoint} className="px-4 py-2 rounded-lg bg-ccr-blue/20 font-semibold text-ccr-cream">
                {step.action}
              </a>
            ) : (
              <button onClick={() => checkOrRun(key)} disabled={loading === key} className="px-4 py-2 rounded-lg bg-ccr-gold font-semibold text-ccr-ink disabled:opacity-50">
                {loading === key ? "⟳" : step.action}
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
