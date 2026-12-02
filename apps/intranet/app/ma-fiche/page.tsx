import { prisma } from "@ccr/database";
import { QuartierField } from "@ccr/ui/src/quartier-field";
import type { Metadata } from "next";
import Image from "next/image";
import { PROFESSIONAL_LABELS } from "@/lib/labels";
import { CHURCH_FUNCTIONS, DEPARTMENT_ROLES } from "@/lib/members";
import { NATIONALITIES } from "@/lib/nationalities";
import { submitFiche } from "./actions";
import { FicheSteps } from "./fiche-steps";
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

const field = "mt-1.5 w-full rounded-2xl border border-ccr-ink/10 bg-ccr-cream/60 px-4 py-3 text-base outline-none transition focus:border-ccr-gold focus:bg-white focus:ring-2 focus:ring-ccr-gold/30 sm:text-sm";

function Champ({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-ccr-ink">{label}</span>
      {children}
    </label>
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
            <p className="text-sm text-ccr-cream/70">Quatre étapes pour mettre à jour votre dossier</p>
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
          <form action={submitFiche}>
            {erreur ? (
              <div className="rounded-3xl bg-gradient-to-br from-ccr-magenta/20 to-ccr-magenta/10 backdrop-blur-xl border border-ccr-magenta/30 p-4 text-sm text-ccr-magenta">
                {ERREURS[erreur] ?? "L'envoi n'a pas abouti. Vérifiez les champs et réessayez."}
              </div>
            ) : null}

            <FicheSteps
              steps={[
                {
                  title: "Vos coordonnées",
                  hint: "Pour que l'église puisse vous joindre.",
                  content: (
                    <>
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Champ label="Prénom *"><input name="firstName" required autoComplete="given-name" className={field} /></Champ>
                        <Champ label="Nom *"><input name="lastName" required autoComplete="family-name" className={field} /></Champ>
                      </div>
                      <Champ label="Téléphone *"><input name="phone" type="tel" required autoComplete="tel" placeholder="06 12 34 56 78" className={field} /></Champ>
                      <Champ label="E-mail *"><input name="email" type="email" required autoComplete="email" className={field} /></Champ>
                      <Champ label="Quartier *"><QuartierField required className={field} /></Champ>
                    </>
                  ),
                },
                {
                  title: "Votre profil",
                  content: (
                    <>
                      <Champ label="Je suis *">
                        <select name="category" required className={field} defaultValue="">
                          <option value="" disabled>Choisir…</option>
                          <option value="MAN">Un homme</option>
                          <option value="WOMAN">Une femme</option>
                          <option value="CHILD">Un enfant</option>
                        </select>
                      </Champ>
                      <Champ label="Date de naissance *"><input name="birthDate" type="date" required className={field} /></Champ>
                      <Champ label="Nationalité">
                        <select name="nationality" className={field} defaultValue="">
                          <option value="">Choisir…</option>
                          {NATIONALITIES.map((n) => (
                            <option key={n} value={n}>{n}</option>
                          ))}
                        </select>
                      </Champ>
                      <Champ label="Situation professionnelle *">
                        <select name="professionalStatus" required className={field} defaultValue="">
                          <option value="" disabled>Choisir…</option>
                          {Object.entries(PROFESSIONAL_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                          ))}
                        </select>
                      </Champ>
                    </>
                  ),
                },
                {
                  title: "Votre place dans l'église",
                  hint: "Le département est le lieu où vous servez ; la fonction est votre titre dans l'église. Laissez vide si vous ne servez pas encore.",
                  content: (
                    <>
                      <Champ label="Département où je sers">
                        <select name="departmentId" className={field} defaultValue="">
                          <option value="">Aucun pour l&rsquo;instant</option>
                          <option value="none">Je cherche un département</option>
                          {departments.map((d) => (
                            <option key={d.id} value={d.id}>{d.name}</option>
                          ))}
                        </select>
                      </Champ>
                      <Champ label="Mon rôle dans ce département">
                        <select name="departmentRole" className={field} defaultValue="">
                          <option value="">Choisir…</option>
                          {DEPARTMENT_ROLES.map((r) => (
                            <option key={r} value={r}>{r}</option>
                          ))}
                        </select>
                      </Champ>
                      <Champ label="Fonction dans l'église">
                        <select name="function" className={field} defaultValue="">
                          <option value="">Aucune fonction particulière</option>
                          {CHURCH_FUNCTIONS.map((f) => (
                            <option key={f} value={f}>{f}</option>
                          ))}
                        </select>
                      </Champ>
                    </>
                  ),
                },
                {
                  title: "Titre de séjour",
                  hint: "Facultatif. Ces informations restent confidentielles et servent seulement à vous accompagner.",
                  content: (
                    <>
                      <ResidencySection />
                      <label className="flex items-start gap-3 rounded-2xl bg-ccr-cream p-4">
                        <input type="checkbox" name="consentement" required className="mt-0.5 h-5 w-5 shrink-0 accent-ccr-gold" />
                        <span className="text-sm text-ccr-ink/75">
                          J&rsquo;accepte que l&rsquo;église utilise ces informations pour la gestion de ses membres. *
                        </span>
                      </label>
                    </>
                  ),
                },
              ]}
            />
          </form>
        )}
      </div>
    </main>
  );
}
