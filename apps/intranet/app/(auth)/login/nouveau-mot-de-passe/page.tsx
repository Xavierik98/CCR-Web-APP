import { readFlash } from "@/lib/flash";
import { redirect } from "next/navigation";
import { AuthCard, AuthNotice, authButton, authInput } from "@/components/auth-card";
import { SubmitButton } from "@/components/submit-button";
import { PasswordStrength } from "@/components/password-strength";
import { createSupabaseServerClient } from "@/lib/supabase";
import { setNewPassword } from "../actions";

export const dynamic = "force-dynamic";

// Ouverte par le lien de réinitialisation reçu par e-mail.
export default async function NouveauMotDePassePage({ searchParams }: { searchParams: Promise<{ erreur?: string; raison?: string }> }) {
  const supabase = await createSupabaseServerClient();
  const { data } = (await supabase?.auth.getUser()) ?? { data: { user: null } };
  if (!data.user) redirect("/login/mot-de-passe-oublie?erreur=lien");
  const { erreur, raison } = await searchParams;
  return (
    <AuthCard title="Nouveau mot de passe" subtitle={`Pour ${data.user!.email}`}>
      {raison === "politique" && !erreur ? (
        <AuthNotice tone="magenta">Votre mot de passe ne respecte plus les règles de sécurité de l&rsquo;intranet. Choisissez-en un nouveau pour continuer.</AuthNotice>
      ) : null}
      {erreur === "trop" ? <AuthNotice tone="magenta">Trop de tentatives : patientez une heure avant de réessayer.</AuthNotice> : readFlash(erreur) ? <AuthNotice tone="magenta">{readFlash(erreur)}</AuthNotice> : null}
      <form action={setNewPassword} className="flex flex-col gap-4">
        <label className="block">
          <span className="text-sm font-semibold text-ccr-cream/85">Nouveau mot de passe</span>
          <PasswordStrength className={authInput} email={data.user!.email ?? undefined} />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-ccr-cream/85">Confirmer</span>
          <input name="confirm" type="password" required minLength={12} maxLength={128} autoComplete="new-password" className={authInput} />
        </label>
        <SubmitButton className={authButton} pendingLabel="Enregistrement…">Enregistrer</SubmitButton>
      </form>
    </AuthCard>
  );
}
