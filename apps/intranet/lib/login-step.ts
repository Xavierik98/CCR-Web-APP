import { createHmac, timingSafeEqual } from "node:crypto";

// Étape « mot de passe vérifié » : jeton signé (HMAC) gardé 10 minutes dans
// un cookie, le temps de saisir le code reçu par e-mail.
export const STEP_COOKIE = "ccr_etape";
const TTL = 10 * 60 * 1000;

function secret() {
  const s = process.env.AUTH_STEP_SECRET ?? process.env.SUPABASE_JWT_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!s) throw new Error("Secret de connexion absent");
  return s;
}

export function signStep(email: string) {
  const payload = `${email}|${Date.now() + TTL}`;
  const mac = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${Buffer.from(payload).toString("base64url")}.${mac}`;
}

export function readStep(token: string | undefined | null): string | null {
  if (!token) return null;
  const [p, mac] = token.split(".");
  if (!p || !mac) return null;
  const payload = Buffer.from(p, "base64url").toString("utf8");
  const expected = createHmac("sha256", secret()).update(payload).digest("base64url");
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const [email, exp] = payload.split("|");
  return Number(exp) > Date.now() ? email : null;
}

// Règle de mot de passe : 10 caractères au moins, avec lettres et chiffres.
export function passwordProblem(pw: string) {
  if (pw.length < 10) return "Le mot de passe doit contenir au moins 10 caractères.";
  if (!/[a-zA-Z]/.test(pw) || !/\d/.test(pw)) return "Le mot de passe doit contenir des lettres et des chiffres.";
  return null;
}
