import { prisma } from "@ccr/database";
import { QuartierField } from "@ccr/ui/src/quartier-field";
import type { Metadata } from "next";
import Image from "next/image";
import { PROFESSIONAL_LABELS } from "@/lib/labels";
import { CHURCH_FUNCTIONS } from "@/lib/members";
import { NATIONALITIES } from "@/lib/nationalities";
import { submitFiche } from "./actions";
import { DepartmentStep } from "./department-step";
import { FicheSteps } from "./fiche-steps";
import { ResidencySection } from "./residency-section";
import { ProfileChoice } from "./profile-choice";
import { subgroupsByDepartment } from "@/lib/subgroups";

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
  trop: "Trop de fiches envoyées depuis cet appareil en peu de temps. Réessayez dans une heure.",
  enfant: "Le prénom (et le nom) de chaque enfant doit contenir au moins 2 lettres, sans chiffres.",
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
  searchParams: Promise<{ merci?: string; erreur?: string; nouveau?: string; profil?: string }>;
}) {
  const { merci, erreur, nouveau, profil } = await searchParams;
  // Lien ou affiche « nouveaux venus » : ?nouveau=1 présélectionne le choix.
  const initial = nouveau ? "nouveau" : profil === "membre" ? "membre" : null;
  const [departments, subgroups] = merci ? [[], {}] : await Promise.all([prisma.department.findMany({ orderBy: { name: "asc" } }), subgroupsByDepartment()]);

  return (
    <main className="min-h-screen bg-gradient-to-br from-ccr-cream via-white to-ccr-cream">
      <div className="bg-ccr-ink px-6 pb-20 pt-10 text-ccr-cream">
        <div className="mx-auto flex max-w-2xl items-center gap-4">
          <Image src="/logo-ccr-famille.png" alt="CCR Famille" width={40} height={70} className="h-14 w-auto" />
          <div>
            <h1 className="font-display text-3xl font-black">Ma fiche</h1>
            <p className="text-sm text-ccr-cream/70">{nouveau ? "Bienvenue ! Quelques étapes pour faire connaissance" : "Quelques étapes pour créer ou mettre à jour votre dossier"}</p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-2xl px-6 py-10">
        {merci ? (
          <div className="rounded-3xl bg-gradient-to-br from-ccr-gold/20 to-ccr-gold/10 backdrop-blur-xl border border-ccr-gold/30 p-6 text-center">
            <p className="font-display text-xl font-bold text-ccr-ink">Merci !</p>
            <p className="mt-2 text-sm text-ccr-ink/70">
              {merci === "nouveau"
                ? "Votre fiche a bien été envoyée. Bienvenue dans la famille CCR : une personne de l'église vous contactera très vite."
                : "Votre fiche a bien été envoyée. L'équipe de l'église la vérifie avant de mettre votre dossier à jour."}
            </p>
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
                  title: "Bienvenue",
                  hint: "Dites-nous qui vous êtes : nous adaptons la suite.",
                  content: <ProfileChoice initial={initial} field={field} />,
                },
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
                        <select name="professionalStatus" className={field} defaultValue="">
                          <option value="" disabled>Choisir…</option>
                          {Object.entries(PROFESSIONAL_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                          ))}
                        </select>
                      </Champ>
                      <div className="rounded-2xl bg-ccr-sky/10 p-4">
                        <p className="text-sm font-semibold">Vos enfants (facultatif)</p>
                        <p className="text-xs text-ccr-ink/55">Un enfant ne remplit pas cette fiche : c&rsquo;est vous, parent, qui l&rsquo;inscrivez ici. Il rejoindra l&rsquo;Écodim.</p>
                        <div className="mt-3 space-y-2">
                          {[0, 1, 2, 3].map((i) => (
                            <div key={i} className="grid grid-cols-[1fr_1fr] gap-2 sm:grid-cols-[1fr_1fr_9.5rem]">
                              <input name={`enfant${i}_prenom`} placeholder={`Prénom de l'enfant ${i + 1}`} autoComplete="off" className={field} />
                              <input name={`enfant${i}_nom`} placeholder="NOM" autoComplete="off" className={field} />
                              <input name={`enfant${i}_naissance`} type="date" aria-label={`Date de naissance de l'enfant ${i + 1}`} className={`col-span-2 sm:col-span-1 ${field}`} />
                            </div>
                          ))}
                        </div>
                      </div>
                    </>
                  ),
                },
                {
                  title: "Votre place dans l'église",
                  hint: "Le département est le lieu où vous servez ; la fonction est votre titre dans l'église. Laissez vide si vous ne servez pas encore.",
                  content: (
                    <>
                      <DepartmentStep departments={departments.map((d) => ({ id: d.id, name: d.name }))} field={field} subgroups={subgroups} />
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
