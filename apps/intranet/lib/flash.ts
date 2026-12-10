import { createHmac, timingSafeEqual } from "node:crypto";

// Messages d'erreur transmis dans l'adresse : signés par le serveur, pour
// qu'un lien piégé ne puisse pas faire afficher un faux message
// (« votre compte est bloqué, appelez… »).
const secret = () => process.env.FLASH_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY ?? "ccr-dev";
const sig = (b: string) => createHmac("sha256", secret()).update(`flash:${b}`).digest("base64url").slice(0, 16);

export function flash(text: string) {
  const b = Buffer.from(text.slice(0, 300)).toString("base64url");
  return encodeURIComponent(`${b}.${sig(b)}`);
}

export function readFlash(value: string | undefined | null): string | null {
  if (!value) return null;
  const [b, s] = value.split(".");
  if (!b || !s) return null;
  const want = Buffer.from(sig(b));
  const got = Buffer.from(s);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  return Buffer.from(b, "base64url").toString("utf8");
}
