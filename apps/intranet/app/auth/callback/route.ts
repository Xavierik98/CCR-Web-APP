import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase";

// Retour du lien de réinitialisation du mot de passe reçu par e-mail :
// échange le code contre une session temporaire, puis ouvre la page qui
// permet de choisir le nouveau mot de passe. Cette session n'ouvre pas
// l'intranet (seule la connexion mot de passe + code le fait).
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (code) {
    const supabase = await createSupabaseServerClient();
    const result = await supabase?.auth.exchangeCodeForSession(code);
    if (result && !result.error) return NextResponse.redirect(new URL("/login/nouveau-mot-de-passe", request.url));
  }
  return NextResponse.redirect(new URL("/login/mot-de-passe-oublie?erreur=lien", request.url));
}
