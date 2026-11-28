import { redirect } from "next/navigation";
import { AuthCard, AuthNotice, authButton, authInput } from "@/components/auth-card";
import { createSupabaseServerClient } from "@/lib/supabase";
import { setNewPassword } from "../actions";

export const dynamic = "force-dynamic";

// Ouverte par le lien de réinitialisation reçu par e-mail.
export default async function NouveauMotDePassePage({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const supabase = await createSupabaseServerClient();
  const { data } = (await supabase?.auth.getUser()) ?? { data: { user: null } };
  if (!data.user) redirect("/login/mot-de-passe-oublie?erreur=lien");
  const { erreur } = await searchParams;
  return (
    <AuthCard title="Nouveau mot de passe" subtitle={`Pour ${data.user!.email}`}>
      {erreur ? <AuthNotice tone="magenta">{erreur}</AuthNotice> : null}
      <form action={setNewPassword} className="flex flex-col gap-4">
        <label className="block">
          <span className="text-sm font-semibold text-ccr-ink">Nouveau mot de passe</span>
          <input name="password" type="password" required minLength={10} autoComplete="new-password" className={authInput} />
          <span className="mt-1 block text-xs text-ccr-ink/50">10 caractères au moins, avec des lettres et des chiffres.</span>
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-ccr-ink">Confirmer</span>
          <input name="confirm" type="password" required minLength={10} autoComplete="new-password" className={authInput} />
        </label>
        <button type="submit" className={authButton}>Enregistrer</button>
      </form>
    </AuthCard>
  );
}
