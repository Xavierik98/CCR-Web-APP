import { prisma } from "@ccr/database";
import { requireAccess } from "@/lib/auth";

export async function POST() {
  try {
    await requireAccess("membres", "edit");
    const all = await prisma.member.findMany();
    const seen = new Map();
    for (const m of all) {
      const key = `${m.firstName}${m.lastName}`.toLowerCase();
      if (seen.has(key)) {
        await prisma.member.delete({ where: { id: m.id } });
      } else {
        seen.set(key, m.id);
      }
    }
    await prisma.member.updateMany({
      where: { category: { in: ["OTHER", "AUTRE"] as any } },
      data: { category: null },
    });
    return Response.json({ success: true });
  } catch (err: any) {
    return Response.json({ success: false, error: err.message }, { status: 400 });
  }
}
