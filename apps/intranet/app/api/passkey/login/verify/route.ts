import { prisma } from "@ccr/database";
import { verifyAuthenticationResponse, type AuthenticationResponseJSON } from "@simplewebauthn/server";
import { cookies } from "next/headers";
import { recordAuthEvent } from "@/lib/audit";
import { authAdmin } from "@/lib/auth-accounts";
import { markVerified } from "@/lib/login-verify";
import { CHALLENGE_COOKIE, consumeChallenge, ensurePasskeyTable, readChallenge, relyingParty } from "@/lib/passkeys";
import { rateLimit, securityEvent } from "@/lib/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase";

export const dynamic = "force-dynamic";

const refuse = (erreur: string, status = 400) => Response.json({ ok: false, erreur }, { status });

export async function POST(request: Request) {
  if (!(await rateLimit("passkey-verification", 20, 900))) return refuse("Trop de tentatives. Patientez un quart d'heure.", 429);
  const jar = await cookies();
  const challenge = readChallenge(jar.get(CHALLENGE_COOKIE)?.value, "connexion");
  jar.delete({ name: CHALLENGE_COOKIE, path: "/api/passkey" });
  // Défi à usage unique : le même ne peut pas être présenté deux fois.
  if (!challenge || !(await consumeChallenge(challenge.challenge))) return refuse("Délai dépassé. Recommencez.");
  const body = (await request.json().catch(() => null)) as { response?: AuthenticationResponseJSON } | null;
  if (!body?.response?.id) return refuse("Réponse de l'appareil manquante.");

  await ensurePasskeyTable();
  const key = await prisma.passkey.findUnique({ where: { credentialId: body.response.id }, include: { user: { select: { id: true, email: true } } } });
  if (!key) return Response.json({ ok: false, oubliee: true, erreur: "Face ID n'est plus activé pour ce compte. Connectez-vous avec votre mot de passe, puis réactivez-le." }, { status: 400 });
  const { rpID, origin } = await relyingParty();
  let verified = false;
  let newCounter = key.counter;
  try {
    const result = await verifyAuthenticationResponse({
      response: body.response,
      expectedChallenge: challenge.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
      credential: { id: key.credentialId, publicKey: new Uint8Array(key.publicKey), counter: key.counter, transports: key.transports },
    });
    verified = result.verified;
    newCounter = result.authenticationInfo.newCounter;
  } catch {
    verified = false;
  }
  if (!verified) {
    await securityEvent("LOGIN_FAILED", `${key.user.email} (Face ID)`, { userId: key.userId });
    return refuse("Vérification refusée. Réessayez ou utilisez votre mot de passe.", 401);
  }
  await prisma.passkey.update({ where: { id: key.id }, data: { counter: newCounter, lastUsedAt: new Date() } });

  // Ouverture de la session Supabase sans mot de passe : lien à usage unique
  // créé côté serveur (jamais envoyé par e-mail), consommé immédiatement.
  const admin = authAdmin();
  const supabase = await createSupabaseServerClient();
  if (!admin || !supabase) return refuse("Service de connexion indisponible.", 503);
  const { data: link, error } = await admin.auth.admin.generateLink({ type: "magiclink", email: key.user.email });
  const tokenHash = link?.properties?.hashed_token;
  if (error || !tokenHash) return refuse("Connexion impossible pour le moment. Utilisez votre mot de passe.", 503);
  const { data: session } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: "magiclink" });
  if (!session.session || !(await markVerified(key.user.email, session.session.access_token))) {
    await recordAuthEvent("LOGIN_FAILED", key.user.email, key.userId);
    return refuse("Votre accès à l'intranet n'est plus actif.", 403);
  }
  // L'écran de reconnaissance a déjà salué la personne.
  jar.delete("ccr_accueil");
  return Response.json({ ok: true, redirect: "/tableau-de-bord" });
}
