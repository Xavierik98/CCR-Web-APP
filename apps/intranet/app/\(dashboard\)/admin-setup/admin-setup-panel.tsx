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
  database: {
    name: "Migration Base de Données",
    description: "Créer les tables DepartmentEvent et Config",
    status: "pending",
    action: "Vérifier/Appliquer",
    endpoint: "/api/admin/setup-database",
  },
  cleanup: {
    name: "Nettoyage Départements",
    description: "Supprimer les entrées qui ne sont pas des vrais départements",
    status: "pending",
    action: "Vérifier/Nettoyer",
    endpoint: "/api/admin/cleanup-departments",
  },
  members: {
    name: "Données Membres",
    description: "Créer Divin BOBOZE et assigner les responsables",
    status: "pending",
    action: "Vérifier/Créer",
    endpoint: "/api/admin/setup-database",
  },
  events: {
    name: "Événements Récurrents",
    description: "Créer répétitions, prières, nettoyage",
    status: "pending",
    action: "Vérifier/Créer",
    endpoint: "/api/admin/setup-database",
  },
  config: {
    name: "Configuration WhatsApp",
    description: "Configurer les numéros de groupes WhatsApp",
    status: "pending",
    action: "Configurer",
    endpoint: "/config-whatsapp",
  },
};

export function AdminSetupPanel() {
  const [steps, setSteps] = useState<Record<SetupStep, StepStatus>>(STEPS);
  const [loading, setLoading] = useState<SetupStep | null>(null);

  const checkOrRun = async (stepKey: SetupStep, isPost: boolean = true) => {
    setLoading(stepKey);

    try {
      const method = isPost ? "POST" : "GET";
      const res = await fetch(steps[stepKey].endpoint, { method });
      const data = await res.json();

      setSteps((prev) => ({
        ...prev,
        [stepKey]: {
          ...prev[stepKey],
          status: data.ok ? "done" : "pending",
        },
      }));
    } catch (err) {
      console.error("Error:", err);
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="space-y-4">
      {(Object.entries(steps) as Array<[SetupStep, StepStatus]>).map(
        ([key, step]) => (
          <div
            key={key}
            className="rounded-2xl border border-ccr-cream/20 bg-ccr-cream/5 p-6 backdrop-blur"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="font-semibold text-ccr-cream">{step.name}</h3>
                  <span
                    className={`inline-block px-2 py-1 rounded text-xs font-bold ${
                      step.status === "done"
                        ? "bg-green-500/20 text-green-200"
                        : step.status === "checking"
                        ? "bg-yellow-500/20 text-yellow-200"
                        : "bg-gray-500/20 text-gray-200"
                    }`}
                  >
                    {step.status === "done"
                      ? "✓ Fait"
                      : step.status === "checking"
                      ? "⟳ Vérification"
                      : "○ À faire"}
                  </span>
                </div>
                <p className="text-sm text-ccr-cream/70">{step.description}</p>
              </div>

              {key === "config" ? (
                <a
                  href={step.endpoint}
                  className="inline-flex px-4 py-2 rounded-lg bg-ccr-blue/20 border border-ccr-blue/30 font-semibold text-ccr-cream hover:bg-ccr-blue/30 transition-colors active:scale-95"
                >
                  Aller à {step.action}
                </a>
              ) : (
                <button
                  onClick={() => checkOrRun(key, true)}
                  disabled={loading === key}
                  className="px-4 py-2 rounded-lg bg-ccr-gold/80 font-semibold text-ccr-ink hover:bg-ccr-gold transition-colors active:scale-95 disabled:opacity-50"
                >
                  {loading === key ? "⟳" : step.action}
                </button>
              )}
            </div>
          </div>
        )
      )}

      {/* Instructions finales */}
      <div className="mt-8 rounded-2xl border border-ccr-cream/20 bg-ccr-cream/5 p-6 backdrop-blur">
        <h3 className="font-semibold text-ccr-cream mb-4">Ordre recommandé</h3>
        <ol className="space-y-2 text-sm text-ccr-cream/80">
          <li>
            <span className="font-semibold text-ccr-gold">1.</span> Migration Base de Données
          </li>
          <li>
            <span className="font-semibold text-ccr-gold">2.</span> Nettoyage Départements
          </li>
          <li>
            <span className="font-semibold text-ccr-gold">3.</span> Données Membres
          </li>
          <li>
            <span className="font-semibold text-ccr-gold">4.</span> Événements Récurrents
          </li>
          <li>
            <span className="font-semibold text-ccr-gold">5.</span> Configuration WhatsApp
          </li>
        </ol>
      </div>
    </div>
  );
}
