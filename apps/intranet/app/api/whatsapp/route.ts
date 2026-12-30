import { rateLimit } from "@/lib/rate-limit";
import { reachable, siteContact } from "@/lib/site-contact";

export const dynamic = "force-dynamic";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ccr-famille-public.vercel.app";

const go = (url: string) =>
  new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow" } });

// Boutons WhatsApp du site public : la conversation s'ouvre avec la personne
// désignée dans l'intranet. En cas de doute (personne sans numéro, trop de
// demandes), le visiteur arrive sur la page Contact.
export async function GET(request: Request) {
  const text = (new URL(request.url).searchParams.get("texte") ?? "").slice(0, 600);
  try {
    if (!(await rateLimit("whatsapp-site", 60, 600))) return go(`${SITE}/contact`);
    const contact = await siteContact();
    const number = reachable(contact?.member.phone);
    return go(number ? `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}` : `${SITE}/contact`);
  } catch {
    return go(`${SITE}/contact`);
  }
}
