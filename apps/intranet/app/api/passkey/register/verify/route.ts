import { prisma } from "@ccr/database";
import { verifyRegistrationResponse, type RegistrationResponseJSON } from "@simplewebauthn/server";
import { cookies, headers } from "next/headers";
import { recordAuthEvent } from "@/lib/audit";
import { getVerifiedUser } from "@/lib/auth";
import { CHALLENGE_COOKIE, consumeChallenge, deviceLabel, ensurePasskeyTable, readChallenge, relyingParty } from "@/lib/passkeys";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getVerifiedUser();
  if (!user) return Response.json({ ok: false, erreur: "Session expirée. Reconnectez-vous." }, { status: 401 });
  const jar = await cookies();
  const challenge = readChallenge(jar.get(CHALLENGE_COOKIE)?.value, "inscription");
  jar.delete({ name: CHALLENGE_COOKIE, path: "/api/passkey" });
  if (!challenge || challenge.userId !== user.id || !(await consumeChallenge(challenge.challenge))) return Response.json({ ok: false, erreur: "Délai dépassé. Recommencez." }, { status: 400 });
  const body = (await request.json().catch(() => null)) as { response?: RegistrationResponseJSON } | null;
  if (!body?.response) return Response.json({ ok: false, erreur: "Réponse de l'appareil manquante." }, { status: 400 });
  const { rpID, origin } = await relyingParty();
  try {
    const result = await verifyRegistrationResponse({
      response: body.response,
      expectedChallenge: challenge.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
    });
    if (!result.verified || !result.registrationInfo) return Response.json({ ok: false, erreur: "L'appareil n'a pas pu être vérifié." }, { status: 400 });
    const { credential } = result.registrationInfo;
    await ensurePasskeyTable();
    const ua = (await headers()).get("user-agent") ?? "";
    // Une clé déjà rattachée à un compte n'est jamais déplacée vers un autre.
    if (await prisma.passkey.findUnique({ where: { credentialId: credential.id }, select: { id: true } })) return Response.json({ ok: false, erreur: "Cette clé est déjà enregistrée." }, { status: 409 });
    await prisma.passkey.create({
      data: { userId: user.id, credentialId: credential.id, publicKey: Buffer.from(credential.publicKey), counter: credential.counter, transports: credential.transports ?? [], deviceName: deviceLabel(ua) },
    });
    await recordAuthEvent("LOGIN", `${user.email} (Face ID activé)`, user.id);
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false, erreur: "L'appareil n'a pas pu être vérifié." }, { status: 400 });
  }
}
