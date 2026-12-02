import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { markVerified } from "@/lib/login-verify";
import { STEP_COOKIE, readStep } from "@/lib/login-step";
import { createSupabaseServerClient } from "@/lib/supabase";

// Retour des liens reçus par e-mail :
// - etape=code : lien de connexion envoyé après le mot de passe (étape 2),
//   accepté seulement dans le navigateur où le mot de passe a été saisi ;
// - sinon : lien de réinitialisation du mot de passe, qui ouvre la page de
//   choix du nouveau mot de passe (cette session n'ouvre pas l'intranet).
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const step = request.nextUrl.searchParams.get("etape");
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const supabase = await createSupabaseServerClient();
  // Lien de réinitialisation à jeton : valable sur n'importe quel appareil,
  // contrairement au lien à code, lié au navigateur qui a fait la demande.
  if (tokenHash && supabase && request.nextUrl.searchParams.get("type") === "recovery") {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "recovery" });
    if (!error) return NextResponse.redirect(new URL("/login/nouveau-mot-de-passe", request.url));
    return NextResponse.redirect(new URL("/login/mot-de-passe-oublie?erreur=lien", request.url));
  }
  if (code && supabase) {
    const result = await supabase.auth.exchangeCodeForSession(code);
    if (!result.error && result.data.session) {
      if (step === "code") {
        const jar = await cookies();
        const email = readStep(jar.get(STEP_COOKIE)?.value);
        const sessionEmail = result.data.user?.email?.toLowerCase();
        if (email && sessionEmail === email && (await markVerified(email, result.data.session.access_token))) {
          jar.delete(STEP_COOKIE);
          return NextResponse.redirect(new URL("/tableau-de-bord", request.url));
        }
        await supabase.auth.signOut({ scope: "local" });
        return NextResponse.redirect(new URL("/login?erreur=navigateur", request.url));
      }
      return NextResponse.redirect(new URL("/login/nouveau-mot-de-passe", request.url));
    }
  }
  return NextResponse.redirect(new URL(step === "code" ? "/login?erreur=lien" : "/login/mot-de-passe-oublie?erreur=lien", request.url));
}
