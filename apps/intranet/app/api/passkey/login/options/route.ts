import { generateAuthenticationOptions } from "@simplewebauthn/server";
import { cookies } from "next/headers";
import { CHALLENGE_COOKIE, challengeCookieOptions, relyingParty, signChallenge } from "@/lib/passkeys";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Connexion par Face ID : le téléphone propose lui-même la clé enregistrée
// (aucun e-mail à saisir).
export async function POST() {
  if (!(await rateLimit("passkey-connexion", 20, 900))) return Response.json({ ok: false, erreur: "Trop de tentatives. Patientez un quart d'heure." }, { status: 429 });
  const { rpID } = await relyingParty();
  const options = await generateAuthenticationOptions({ rpID, userVerification: "required", allowCredentials: [] });
  (await cookies()).set(CHALLENGE_COOKIE, signChallenge(options.challenge, "connexion"), challengeCookieOptions);
  return Response.json({ ok: true, options }, { headers: { "Cache-Control": "no-store" } });
}
