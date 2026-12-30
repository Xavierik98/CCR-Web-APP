import { rejectRequest } from "@/lib/public-api";
import { prisma } from "@ccr/database";
import { getVerifiedUser } from "@/lib/auth";

type Body = { endpoint?: string; keys?: { p256dh?: string; auth?: string }; device?: string };

// Enregistre (ou retire) l'abonnement push de cet appareil pour la personne connectée.
export async function POST(request: Request) {
  const refused = rejectRequest(request);
  if (refused) return refused;
  const user = await getVerifiedUser();
  if (!user) return Response.json({ ok: false }, { status: 401 });
  const body = (await request.json().catch(() => ({}))) as Body;
  const endpoint = body.endpoint?.slice(0, 1000);
  const p256dh = body.keys?.p256dh?.slice(0, 200);
  const auth = body.keys?.auth?.slice(0, 100);
  if (!endpoint?.startsWith("https://") || !p256dh || !auth) return Response.json({ ok: false }, { status: 400 });
  const device = body.device?.slice(0, 120) ?? null;
  await prisma.pushSubscription.upsert({
    where: { endpoint },
    create: { userId: user.id, endpoint, p256dh, auth, device },
    update: { userId: user.id, p256dh, auth, device },
  });
  return Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  const refused = rejectRequest(request);
  if (refused) return refused;
  const user = await getVerifiedUser();
  if (!user) return Response.json({ ok: false }, { status: 401 });
  const { endpoint } = (await request.json().catch(() => ({}))) as Body;
  if (endpoint) await prisma.pushSubscription.deleteMany({ where: { endpoint, userId: user.id } });
  return Response.json({ ok: true });
}
