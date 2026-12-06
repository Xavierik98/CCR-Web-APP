import { randomUUID } from "node:crypto";

// Photo de badge envoyée depuis « Ma fiche » (page publique, sans compte) :
// déjà réduite dans le navigateur, déposée ici avec la clé de service.
export async function uploadFichePhoto(dataUrl: string | null): Promise<string | null> {
  const m = dataUrl?.match(/^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/);
  if (!m) return null;
  const bytes = Buffer.from(m[1], "base64");
  // JPEG uniquement, 800 Ko au plus.
  if (bytes.length > 800 * 1024 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  const path = `photos/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.jpg`;
  const res = await fetch(`${url}/storage/v1/object/medias/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, apikey: key, "Content-Type": "image/jpeg", "x-upsert": "false" },
    body: bytes,
  });
  return res.ok ? `${url}/storage/v1/object/public/medias/${path}` : null;
}
