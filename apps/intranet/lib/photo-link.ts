import { createHmac, timingSafeEqual } from "node:crypto";
import { siteOrigin } from "./tasks";

// Lien personnel pour qu'un membre ajoute lui-même la photo de son badge,
// sans compte : /ma-photo/<id>.<signature>. La signature empêche de changer
// la photo de quelqu'un d'autre.
const secret = () => process.env.PHOTO_LINK_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY ?? "";

const sign = (memberId: string) => createHmac("sha256", secret()).update(`photo:${memberId}`).digest("base64url").slice(0, 22);

export function photoKey(memberId: string) {
  return `${memberId}.${sign(memberId)}`;
}

export function memberFromPhotoKey(key: string): string | null {
  const [id, sig] = decodeURIComponent(key).split(".");
  if (!id || !sig || !secret()) return null;
  const a = Buffer.from(sig), b = Buffer.from(sign(id));
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}

// Lien complet, ouvert depuis WhatsApp.
export async function photoLink(memberId: string) {
  return `${await siteOrigin()}/ma-photo/${photoKey(memberId)}`;
}
