import { redirect } from "next/navigation";
import { MfaEnroll } from "@/components/mfa-forms";
import { getCurrentUser } from "@/lib/auth";
import { assurance } from "@/lib/mfa";
import { supabaseEnv } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function ActiverPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const level = await assurance();
  if (level?.currentLevel === "aal2") redirect("/tableau-de-bord");
  if (level?.nextLevel === "aal2") redirect("/securite/code");
  const env = supabaseEnv();
  if (!env) redirect("/login");
  return (
    <>
      <p className="mb-4 text-sm text-ccr-ink/70">
        Votre rôle donne accès à des données sensibles : un code à usage unique vous sera demandé à chaque connexion, en plus du lien reçu par e-mail.
      </p>
      <MfaEnroll url={env.url} anonKey={env.key} />
    </>
  );
}
