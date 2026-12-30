import { rateLimit } from "@/lib/rate-limit";
import { reachable, siteContact, siteDepartment } from "@/lib/site-contact";

export const dynamic = "force-dynamic";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ccr-famille-public.vercel.app";

const go = (url: string) =>
  new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex, nofollow" } });

// Boutons WhatsApp du site public : la conversation s'ouvre avec la personne
// désignée dans l'intranet. En cas de doute (personne sans numéro, trop de
// demandes), le visiteur arrive sur la page Contact.
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const text = (params.get("texte") ?? "").slice(0, 600);
  const department = (params.get("departement") ?? "").slice(0, 80);
  try {
    if (!(await rateLimit("whatsapp-site", 60, 600))) return go(`${SITE}/contact`);
    // Pour rejoindre un département : son responsable, sinon son adjoint,
    // sinon la personne qui reçoit les messages du site.
    const leader = department ? (await siteDepartment(department))?.leaders.find((l) => reachable(l.phone)) : null;
    const number = reachable(leader?.phone) ?? reachable((await siteContact())?.member.phone);
    return go(number ? `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}` : `${SITE}/contact`);
  } catch {
    return go(`${SITE}/contact`);
  }
}
