// Vérification d'un certificat : d'abord ceux créés dans l'intranet, puis
// ceux du Gospel Culture Day 2026, délivrés par l'interface de certification
// de la JCCR (codes GCD26-XXXX-XXXX).
const INTRANET_URL = process.env.NEXT_PUBLIC_INTRANET_URL ?? "https://ccr-famille-intranet.vercel.app";
export const GCD_VERIFY_URL = "https://ccr-certification.vercel.app/verifier";

export type Verification =
  | { found: false }
  | {
      found: true;
      valid: boolean;
      code: string;
      recipientName: string;
      eventName: string;
      eventDate: string | null;
      mention: string | null;
      issuedAt: string | null;
      source: "intranet" | "gcd";
    };

async function fromIntranet(code: string): Promise<Verification | null> {
  const res = await fetch(`${INTRANET_URL}/api/certificats/${encodeURIComponent(code)}`, { cache: "no-store" });
  if (res.status === 404) return { found: false };
  if (!res.ok) return null;
  return { ...((await res.json()) as Extract<Verification, { found: true }>), source: "intranet" };
}

async function fromCultureDay(code: string): Promise<Verification | null> {
  const res = await fetch(`${new URL("/api/verify", GCD_VERIFY_URL)}?code=${encodeURIComponent(code)}`, { cache: "no-store" });
  if (!res.ok) return null;
  const d = (await res.json()) as { valid?: boolean; name?: string; role?: string; created_at?: string };
  if (!d.valid) return { found: false };
  return {
    found: true,
    valid: true,
    code,
    recipientName: d.name ?? "",
    eventName: "Gospel Culture Day 2026 · JCCR",
    eventDate: null,
    mention: d.role ?? null,
    issuedAt: d.created_at ?? null,
    source: "gcd",
  };
}

// Code saisi sans tirets ou en minuscules : GCD26Q9KMR63G devient GCD26-Q9KM-R63G.
export function normalizeCode(raw: string) {
  const c = raw.toUpperCase().replace(/[^A-Z0-9-]/g, "");
  const m = c.replace(/-/g, "").match(/^(GCD26)([A-Z0-9]{4})([A-Z0-9]{4})$/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : c;
}

export async function verifyCertificate(code: string): Promise<Verification | null> {
  const [a, b] = await Promise.all([fromIntranet(code).catch(() => null), fromCultureDay(code).catch(() => null)]);
  if (a?.found) return a;
  if (b?.found) return b;
  // Introuvable seulement si les deux sources ont pu répondre.
  return a && b ? { found: false } : (a ?? b);
}
