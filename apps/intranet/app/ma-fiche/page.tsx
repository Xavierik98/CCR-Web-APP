import { prisma } from "@ccr/database";
import { QuartierField } from "@ccr/ui/src/quartier-field";
import type { Metadata } from "next";
import { CheckedField } from "@ccr/ui/src/checked-field";
import Image from "next/image";
import { PROFESSIONAL_LABELS } from "@/lib/labels";
import { CHURCH_FUNCTIONS } from "@/lib/members";
import { NATIONALITIES } from "@/lib/nationalities";
import { submitFiche } from "./actions";
import { ResidencySection } from "./residency-section";

export const metadata: Metadata = {
  title: "Ma fiche membre | CCR Famille",
  description: "Mettez à jour vos informations de membre de CCR Famille Casablanca.",
};

export const dynamic = "force-dynamic";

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
            <p className="font-display text-xl font-bold text-ccr-gold">✓ Merci!</p>
            <p className="mt-2 text-sm text-ccr-ink/70">Votre fiche a été enregistrée.</p>
          </div>
        ) : (
          <form action={submitFiche} className="space-y-6">
            {erreur ? (
              <div className="rounded-3xl bg-gradient-to-br from-ccr-magenta/20 to-ccr-magenta/10 backdrop-blur-xl border border-ccr-magenta/30 p-4 text-sm text-ccr-magenta">
                {erreur}
              </div>
            ) : null}

            {/* SECTION 1 */}
            <SectionBox number={1} title="Identité">
              <input name="firstName" placeholder="Prénom" required className={field} />
              <input name="lastName" placeholder="Nom" required className={field} />
              <input name="phone" type="tel" placeholder="Téléphone" className={field} />
              <input name="email" type="email" placeholder="E-mail" className={field} />
              <QuartierField />
            </SectionBox>

            {/* SECTION 2 */}
            <SectionBox number={2} title="Profil">
              <select name="category" className={field}>
                <option value="">Catégorie</option>
                <option value="MAN">Homme</option>
                <option value="WOMAN">Femme</option>
                <option value="CHILD">Enfant</option>
              </select>
              <input name="birthDate" type="date" className={field} />
              <select name="professionalStatus" className={field}>
                <option value="">Situation professionnelle</option>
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
              <select name="department" className={field}>
                <option value="">Département</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
              <div className="mt-4">
                <p className="text-xs font-semibold mb-2">Fonctions</p>
                <div className="grid grid-cols-2 gap-2">
                  {CHURCH_FUNCTIONS.map((f) => (
                    <label key={f} className="flex items-center gap-2 text-sm">
                      <input type="checkbox" name="functions" value={f} className="accent-ccr-gold" />
                      {f}
                    </label>
                  ))}
                </div>
              </div>
            </SectionBox>

            {/* RÉSIDENCY */}
            <ResidencySection />

            {/* CONSENTEMENT */}
            <label className="flex items-start gap-3 rounded-3xl bg-white/15 backdrop-blur-3xl border border-white/20 p-4">
              <input type="checkbox" name="consent" required className="mt-1 accent-ccr-gold" />
              <span className="text-xs text-ccr-ink/70">
                J'accepte que CCR Famille utilise mes informations pour m'accompagner spirituellement et administrativement.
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
