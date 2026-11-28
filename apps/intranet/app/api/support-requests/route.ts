import { prisma } from "@ccr/database";
import { requireAccess } from "@/lib/auth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const status = url.searchParams.get("status") || "NEW";

  try {
    await requireAccess("social");

    const requests = await prisma.supportRequest.findMany({
      where: { status: status as any },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: {
        member: { select: { id: true, firstName: true, lastName: true } },
        movements: { include: { item: { select: { name: true, unit: true } } } },
      },
    });

    return Response.json({ success: true, data: requests });
  } catch (err: any) {
    return Response.json({ success: false, error: err.message }, { status: 401 });
  }
}
