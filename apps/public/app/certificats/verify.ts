// Vérification d'un certificat auprès de l'intranet (seule source de vérité).
const INTRANET_URL = process.env.NEXT_PUBLIC_INTRANET_URL ?? "https://ccr-famille-intranet.vercel.app";

export type Verification =
  | { found: false }
  | { found: true; valid: boolean; code: string; recipientName: string; eventName: string; eventDate: string; mention: string | null; issuedAt: string };

export async function verifyCertificate(code: string): Promise<Verification | null> {
  try {
    const res = await fetch(`${INTRANET_URL}/api/certificats/${encodeURIComponent(code)}`, { cache: "no-store" });
    if (res.status === 404) return { found: false };
    if (!res.ok) return null;
    return (await res.json()) as Verification;
  } catch {
    return null;
  }
}
