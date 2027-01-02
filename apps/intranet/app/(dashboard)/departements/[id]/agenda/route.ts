import { prisma } from "@ccr/database";
import { canOpen, getVerifiedUser } from "@/lib/auth";
import { loadDepartmentEvents, programmeIcs } from "@/lib/department-programme";

export const dynamic = "force-dynamic";

// Programme du département à ajouter à son agenda (événements hebdomadaires).
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getVerifiedUser();
  if (!user || !(await canOpen(user, "departements"))) return new Response("Accès refusé", { status: 403 });
  const { id } = await params;
  const dept = await prisma.department.findUnique({ where: { id }, select: { name: true } });
  if (!dept) return new Response("Introuvable", { status: 404 });
  const { events } = await loadDepartmentEvents(id);
  return new Response(programmeIcs(dept.name, events), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="programme-${dept.name.toLowerCase().normalize("NFD").replace(/[^a-z0-9]+/g, "-")}.ics"`,
    },
  });
}
