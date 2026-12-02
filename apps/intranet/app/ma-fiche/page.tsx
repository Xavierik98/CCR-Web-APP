import { prisma } from "@ccr/database";
import { QuartierField } from "@ccr/ui/src/quartier-field";
import type { Metadata } from "next";
import Image from "next/image";
import { PROFESSIONAL_LABELS } from "@/lib/labels";
import { CHURCH_FUNCTIONS } from "@/lib/members";
import { NATIONALITIES } from "@/lib/nationalities";
import { submitFiche } from "./actions";
import { ResidencySection } from "./residency-section";

export const metadata: Metadata = {
  title: "Ma fiche membre | CCR Famille",
};

export const dynamic = "force-dynamic";

const ERREURS: Record<string, string> = {
  consentement: "Merci de cocher la case d'accord pour l'utilisation de vos informations.",
  nom: "Merci d'indiquer votre prénom et votre nom.",
  telephone: "Le numéro de téléphone n'est pas valide.",
  email: "L'adresse e-mail n'est pas valide.",
  incomplet: "Il manque une information obligatoire : catégorie, date de naissance, situation professionnelle ou quartier.",
};

const field = "mt-1 w-full rounded-2xl border border-white/40 bg-white/70 backdrop-blur-md px-4 py-2.5 text-sm outline-none transition-all duration-200 focus:border-ccr-gold focus:ring-2 focus:ring-ccr-gold/40 focus:bg-white/90 shadow-sm hover:shadow-md";

function SectionBox({ number, title, children }: { number: 1 | 2 | 3; title: string; children: React.ReactNode }) {
  const percentage = number === 1 ? 33 : number === 2 ? 66 : 100;
  return (
    <div className="rounded-3xl bg-white/15 backdrop-blur-3xl border border-white/20 p-6 shadow-lg">
      <div className="flex items-center justify-between mb-4">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-ccr-gold to-ccr-magenta text-white font-bold text-sm">
              {number}
            </span>
            <h2 className="font-display text-sm font-bold text-ccr-ink">{title}</h2>
          </div>
        </div>
        <div className="text-right">
          <div className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-ccr-gold to-ccr-magenta">
            {number}/3
          </div>
        </div>
      </div>
      
      <div className="mb-4 h-1.5 bg-white/20 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-ccr-gold to-ccr-magenta transition-all duration-300"
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="space-y-3">{children}</div>
    </div>
  );
}

export default async function MaFichePage({
  searchParams,
}: {
  searchParams: Promise<{ merci?: string; erreur?: string }>;
}) {
  const { merci, erreur } = await searchParams;
  const departments = merci ? [] : await prisma.department.findMany({ orderBy: { name: "asc" } });

  return (
    <main className="min-h-screen bg-gradient-to-br from-ccr-cream via-white to-ccr-cream">
      <div className="bg-ccr-ink px-6 pb-20 pt-10 text-ccr-cream">
        <div className="mx-auto flex max-w-2xl items-center gap-4">
          <Image src="/logo-ccr-famille.png" alt="CCR Famille" width={40} height={70} className="h-14 w-auto" />
          <div>
            <h1 className="font-display text-3xl font-black">Ma fiche</h1>
            <p className="text-sm text-ccr-cream/70">3 sections faciles</p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-6 py-10">
        {merci ? (
          <div className="rounded-3xl bg-gradient-to-br from-ccr-gold/20 to-ccr-gold/10 backdrop-blur-xl border border-ccr-gold/30 p-6 text-center">
            <p className="font-display text-xl font-bold text-ccr-ink">Merci !</p>
            <p className="mt-2 text-sm text-ccr-ink/70">Votre fiche a bien été envoyée. L&rsquo;équipe de l&rsquo;église la vérifie avant de mettre votre dossier à jour.</p>
          </div>
        ) : (
          <form action={submitFiche} className="space-y-6">
            {erreur ? (
              <div className="rounded-3xl bg-gradient-to-br from-ccr-magenta/20 to-ccr-magenta/10 backdrop-blur-xl border border-ccr-magenta/30 p-4 text-sm text-ccr-magenta">
                {ERREURS[erreur] ?? "L'envoi n'a pas abouti. Vérifiez les champs et réessayez."}
              </div>
            ) : null}

            {/* SECTION 1 */}
            <SectionBox number={1} title="Identité">
              <input name="firstName" placeholder="Prénom *" required className={field} />
              <input name="lastName" placeholder="Nom *" required className={field} />
              <input name="phone" type="tel" placeholder="Téléphone *" required className={field} />
              <input name="email" type="email" placeholder="E-mail *" required className={field} />
              <QuartierField required className={field} />
            </SectionBox>

            {/* SECTION 2 */}
            <SectionBox number={2} title="Profil">
              <select name="category" required className={field}>
                <option value="">Catégorie *</option>
                <option value="MAN">Homme</option>
                <option value="WOMAN">Femme</option>
                <option value="CHILD">Enfant</option>
              </select>
              <label className="block text-xs font-semibold text-ccr-ink/70">
                Date de naissance *
                <input name="birthDate" type="date" required className={field} />
              </label>
              <select name="professionalStatus" required className={field}>
                <option value="">Situation pro *</option>
                {Object.entries(PROFESSIONAL_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </SectionBox>

            {/* SECTION 3 */}
            <SectionBox number={3} title="Église">
              <select name="nationality" className={field}>
                <option value="">Nationalité</option>
                {NATIONALITIES.map((n) => (
                  <option key={n} value={n}>{n}</option>
                ))}
              </select>
              <select name="departmentId" className={field}>
                <option value="">Aucun département</option>
                <option value="none">Je cherche un département</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
              <select name="function" className={field}>
                <option value="">Fonction dans l'église</option>
                {CHURCH_FUNCTIONS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </SectionBox>

            {/* RÉSIDENCY */}
            <ResidencySection />

            {/* CONSENTEMENT */}
            <label className="flex items-start gap-3 rounded-3xl bg-white/15 backdrop-blur-3xl border border-white/20 p-4">
              <input type="checkbox" name="consentement" required className="mt-1 accent-ccr-gold" />
              <span className="text-xs text-ccr-ink/70">
                J&rsquo;accepte que l&rsquo;église utilise ces informations pour la gestion de ses membres. *
              </span>
            </label>

            {/* BOUTON */}
            <button
              type="submit"
              className="w-full rounded-full bg-gradient-to-r from-ccr-gold to-ccr-magenta px-6 py-3 text-sm font-semibold text-white transition-all duration-200 shadow-sm hover:shadow-md active:scale-95"
            >
              Valider ma fiche
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
