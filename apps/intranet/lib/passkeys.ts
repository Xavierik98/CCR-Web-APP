// Module serveur : clés d'accès (passkeys) pour se connecter avec Face ID,
// Touch ID, l'empreinte ou le code du téléphone, une fois que la personne
// s'est déjà connectée avec son mot de passe sur cet appareil.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { prisma } from "@ccr/database";
import { PASSKEY_DDL } from "./schema-upkeep";
import { headers } from "next/headers";

export const CHALLENGE_COOKIE = "ccr_passkey";
const TTL = 5 * 60 * 1000;
export const RP_NAME = "CCR Famille";

// Domaine de confiance : jamais déduit d'un en-tête « Host » arbitraire.
const KNOWN = ["ccr-famille-intranet.vercel.app", process.env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean) as string[];
export async function relyingParty() {
  const host = ((await headers()).get("host") ?? "").toLowerCase();
  if (KNOWN.includes(host)) return { rpID: host, origin: `https://${host}` };
  if (/^localhost(:\d+)?$/.test(host)) return { rpID: "localhost", origin: `http://${host}` };
  return { rpID: "ccr-famille-intranet.vercel.app", origin: "https://ccr-famille-intranet.vercel.app" };
}

function secret() {
  const s = process.env.AUTH_STEP_SECRET ?? process.env.SUPABASE_JWT_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!s) throw new Error("Secret de connexion absent");
  return s;
}

// Défi à usage unique, signé et limité à 5 minutes, gardé dans un cookie.
export function signChallenge(challenge: string, purpose: "inscription" | "connexion", userId = "") {
  const payload = `${challenge}|${purpose}|${userId}|${Date.now() + TTL}`;
  const mac = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${Buffer.from(payload).toString("base64url")}.${mac}`;
}

export function readChallenge(token: string | undefined, purpose: "inscription" | "connexion") {
  if (!token) return null;
  const [p, mac] = token.split(".");
  if (!p || !mac) return null;
  const payload = Buffer.from(p, "base64url").toString("utf8");
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url");
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const [challenge, kind, userId, exp] = payload.split("|");
  if (kind !== purpose || Number(exp) < Date.now()) return null;
  return { challenge, userId };
}

// Marque un défi comme utilisé ; faux s'il l'était déjà (ou si la base ne
// répond pas : dans le doute, on refuse).
export async function consumeChallenge(challenge: string) {
  const key = `defi:${createHash("sha256").update(challenge).digest("hex").slice(0, 40)}`;
  try {
    await prisma.rateLimit.create({ data: { key, count: 1, resetAt: new Date(Date.now() + TTL) } });
    return true;
  } catch {
    return false;
  }
}

export const challengeCookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production" && !!process.env.VERCEL, sameSite: "strict" as const, path: "/api/passkey", maxAge: 300 };

let ready: Promise<void> | null = null;
export function ensurePasskeyTable() {
  ready ??= (async () => {
    for (const sql of PASSKEY_DDL) await prisma.$executeRawUnsafe(sql);
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

// Nom lisible de l'appareil (« iPhone », « Android », « Mac »…).
export function deviceLabel(ua: string) {
  if (/iPhone/.test(ua)) return "iPhone";
  if (/iPad/.test(ua)) return "iPad";
  if (/Android/.test(ua)) return "Téléphone Android";
  if (/Macintosh/.test(ua)) return "Mac";
  if (/Windows/.test(ua)) return "Ordinateur Windows";
  return "Appareil";
}
