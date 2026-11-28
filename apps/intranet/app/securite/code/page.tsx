import { redirect } from "next/navigation";
import { MfaVerify } from "@/components/mfa-forms";
import { getCurrentUser } from "@/lib/auth";
import { assurance } from "@/lib/mfa";
import { supabaseEnv } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function CodePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const level = await assurance();
  if (level?.currentLevel === "aal2") redirect("/tableau-de-bord");
  if (level && level.nextLevel !== "aal2") redirect("/securite/activer");
  const env = supabaseEnv();
  if (!env) redirect("/login");
  return <MfaVerify url={env.url} anonKey={env.key} />;
}
