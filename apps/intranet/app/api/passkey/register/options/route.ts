import { prisma } from "@ccr/database";
import { generateRegistrationOptions } from "@simplewebauthn/server";
import { cookies } from "next/headers";
import { getVerifiedUser } from "@/lib/auth";
import { CHALLENGE_COOKIE, RP_NAME, challengeCookieOptions, ensurePasskeyTable, relyingParty, signChallenge } from "@/lib/passkeys";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Activer Face ID sur cet appareil : réservé à une session ouverte avec la
// procédure complète (mot de passe).
export async function POST() {
  const user = await getVerifiedUser();
  if (!user) return Response.json({ ok: false, erreur: "Connectez-vous d'abord avec votre mot de passe." }, { status: 401 });
  if (!(await rateLimit("passkey-inscription", 10, 900, user.email))) return Response.json({ ok: false, erreur: "Trop d'essais. Patientez un quart d'heure." }, { status: 429 });
  await ensurePasskeyTable();
  const { rpID } = await relyingParty();
  const existing = await prisma.passkey.findMany({ where: { userId: user.id }, select: { credentialId: true, transports: true } });
  const options = await generateRegistrationOptions({
    rpName: RP_NAME,
    rpID,
    userName: user.email,
    userDisplayName: user.email,
    userID: new TextEncoder().encode(user.id),
    attestationType: "none",
    excludeCredentials: existing.map((c) => ({ id: c.credentialId, transports: c.transports as never })),
    authenticatorSelection: { residentKey: "required", userVerification: "required", authenticatorAttachment: "platform" },
    preferredAuthenticatorType: "localDevice",
  });
  (await cookies()).set(CHALLENGE_COOKIE, signChallenge(options.challenge, "inscription", user.id), challengeCookieOptions);
  return Response.json({ ok: true, options }, { headers: { "Cache-Control": "no-store" } });
}
