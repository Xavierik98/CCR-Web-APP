import { Metadata } from "next";
import { UpdateForm } from "./update-form";

export const metadata: Metadata = {
  title: "Mise à jour - CCR Famille",
  description: "Mettez à jour vos informations de contact",
};

export default function UpdatePage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-ccr-ink via-ccr-ink to-ccr-blue/10 py-8 px-4">
      <div className="mx-auto max-w-md">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mb-4 inline-block rounded-2xl bg-ccr-gold/20 p-4">
            <svg className="h-12 w-12 text-ccr-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h1 className="font-display text-3xl font-black text-ccr-cream mb-2">Mise à jour</h1>
          <p className="text-sm text-ccr-cream/70">Mettez à jour vos informations de contact pour l'église</p>
        </div>

        {/* Form */}
        <UpdateForm />

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-ccr-cream/50">
          Vos données sont sécurisées et utilisées uniquement par l'équipe de CCR Famille
        </p>
      </div>
    </main>
  );
}
