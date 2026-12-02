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

// Politique de mot de passe (ISO/IEC 27002 § 5.17, recommandations ANSSI) :
// 12 caractères, quatre familles de caractères, ni suite répétée, ni mot de
// passe courant, ni reprise de l'adresse e-mail.
const COMMON = ["password", "motdepasse", "azerty", "qwerty", "123456", "admin", "ccrfamille", "jesus", "soleil", "bonjour"];

export const PASSWORD_RULES = "12 caractères au moins, avec une majuscule, une minuscule, un chiffre et un caractère spécial.";

export function passwordProblem(pw: string, email?: string) {
  if (pw.length < 12) return "Le mot de passe doit contenir au moins 12 caractères.";
  if (pw.length > 128) return "Le mot de passe ne doit pas dépasser 128 caractères.";
  if (!/[a-z]/.test(pw)) return "Ajoutez au moins une lettre minuscule.";
  if (!/[A-Z]/.test(pw)) return "Ajoutez au moins une lettre majuscule.";
  if (!/\d/.test(pw)) return "Ajoutez au moins un chiffre.";
  if (!/[^A-Za-z0-9]/.test(pw)) return "Ajoutez au moins un caractère spécial (par exemple ! ? @ # - _).";
  if (/(.)\1\1/.test(pw)) return "Évitez de répéter trois fois de suite le même caractère.";
  const lower = pw.toLowerCase();
  if (COMMON.some((w) => lower.includes(w))) return "Ce mot de passe est trop courant : choisissez-en un autre.";
  const local = email?.split("@")[0]?.toLowerCase();
  if (local && local.length >= 4 && lower.includes(local)) return "Le mot de passe ne doit pas reprendre votre adresse e-mail.";
  return null;
}
