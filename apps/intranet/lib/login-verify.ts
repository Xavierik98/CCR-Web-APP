// Module serveur ordinaire (pas une action) : jamais appelable depuis le navigateur.
import { prisma } from "@ccr/database";
import { cookies } from "next/headers";
import { ACTIVITY_COOKIE, ACTIVITY_COOKIE_OPTIONS } from "./activity";
import { ensurePasskeyTable } from "./passkeys";
import { recordAuthEvent, requestInfo, sessionIdFromToken } from "./audit";

// Mot de passe changé : toutes les sessions ouvertes sont fermées et les clés
// Face ID retirées (un appareil volé ne garde aucun accès).
export async function revokeSessions(email: string) {
  await ensurePasskeyTable();
  await prisma.user.updateMany({ where: { email }, data: { verifiedSessions: [] } });
  await prisma.passkey.deleteMany({ where: { user: { email } } });
}

// Session ouverte par l'étape 2 (code saisi ou lien de l'e-mail) : elle est
// enregistrée comme vérifiée, la seule que l'intranet accepte.
export async function markVerified(email: string, accessToken: string) {
  const sessionId = sessionIdFromToken(accessToken);
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !sessionId) return false;
  const info = await requestInfo();
  await prisma.user.update({
    where: { id: user.id },
    data: {
      verifiedSessions: [sessionId, ...user.verifiedSessions.filter((s) => s !== sessionId)].slice(0, 5),
      lastSessionId: sessionId,
      lastLoginAt: new Date(),
      lastSeenAt: new Date(),
      lastSeenIp: info.ip,
      lastSeenCity: info.city,
      lastSeenCountry: info.country,
      lastSeenDevice: info.device,
    },
  });
  await recordAuthEvent("LOGIN", email, user.id);
  // Nouvelle session : l'heure d'activité d'une session précédente ne doit
  // pas la faire fermer aussitôt pour inactivité.
  const jar = await cookies();
  jar.set(ACTIVITY_COOKIE, String(Date.now()), ACTIVITY_COOKIE_OPTIONS);
  // Écran d'accueil animé au premier affichage (lu une fois par le navigateur).
  jar.set("ccr_accueil", "1", { path: "/", maxAge: 120, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !!process.env.VERCEL });
  return true;
}

