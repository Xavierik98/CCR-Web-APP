import { prisma } from "@ccr/database";
import { requireAccess } from "@/lib/auth";

export async function POST() {
  try {
    await requireAccess("departements", "edit");

    const updates = [
      { name: "JCCR", newName: "Jeunesse (JCCR)" },
      { name: "Trésorerie", newName: "Finances" },
      { name: "Communication et Digital", newName: "Communication et Digital" },
      { name: "Service d'ordre", newName: "Service d'ordre" },
      { name: "Moniteur/trice Ecodim", newName: "Moniteur/trice Ecodim" },
    ];

    for (const { name, newName } of updates) {
      const dept = await prisma.department.findFirst({ where: { name } });
      if (dept) {
        await prisma.department.update({
          where: { id: dept.id },
          data: { name: newName },
        });
      } else if (name === newName || name === "Communication et Digital" || name === "Service d'ordre" || name === "Moniteur/trice Ecodim") {
        await prisma.department.create({
          data: { name: newName },
        });
      }
    }

    await prisma.department.deleteMany({
      where: { name: "Partenariat" },
    });

    return Response.json({ success: true, message: "Départements mis à jour" });
  } catch (err: any) {
    return Response.json({ success: false, error: err.message }, { status: 400 });
  }
}
