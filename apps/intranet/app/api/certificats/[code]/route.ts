import { prisma } from "@ccr/database";

export const dynamic = "force-dynamic";

// Vérification publique d'un certificat (utilisée par le site) : seulement ce
// qui figure déjà sur le certificat imprimé.
export async function GET(_request: Request, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.trim().toUpperCase().slice(0, 30);
  const c = /^[A-Z0-9-]{6,30}$/.test(code)
    ? await prisma.certificate.findUnique({ where: { code }, select: { code: true, recipientName: true, eventName: true, eventDate: true, mention: true, issuedAt: true, revokedAt: true } })
    : null;
  const headers = { "Cache-Control": "no-store" };
  if (!c) return Response.json({ found: false }, { status: 404, headers });
  return Response.json(
    { found: true, valid: !c.revokedAt, code: c.code, recipientName: c.recipientName, eventName: c.eventName, eventDate: c.eventDate.toISOString().slice(0, 10), mention: c.mention, issuedAt: c.issuedAt.toISOString().slice(0, 10) },
    { headers },
  );
}
