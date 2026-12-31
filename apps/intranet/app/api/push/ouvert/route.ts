import { prisma } from "@ccr/database";
import { isKind, learn, noteKind } from "@/lib/habits";
import { rejectRequest } from "@/lib/public-api";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

// Alerte du téléphone ouverte, parfois intranet fermé et session terminée :
// l'appareil se présente avec son adresse d'abonnement, connue de lui seul.
// Ne donne accès à rien : apprend seulement que cette sorte d'alerte intéresse.
export async function POST(request: Request) {
  const refused = rejectRequest(request);
  if (refused) return refused;
  if (!(await rateLimit("alerte-ouverte", 60, 3600))) return Response.json({ ok: false }, { status: 429 });
  const b = (await request.json().catch(() => ({}))) as { endpoint?: unknown; sorte?: unknown };
  const kind = b.sorte;
  if (typeof b.endpoint === "string" && isKind(kind)) {
    const sub = await prisma.pushSubscription.findUnique({ where: { endpoint: b.endpoint.slice(0, 1000) }, select: { userId: true } });
    if (sub) await learn(sub.userId, (h) => noteKind(h, kind, "opened"));
  }
  return Response.json({ ok: true });
}
