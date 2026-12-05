import { prisma } from "@ccr/database";
import { pushTask } from "./push";

// Sous-groupes de département (Jeunesse : Eden et Bethel).

export async function subgroupsByDepartment() {
  const list = await prisma.departmentSubgroup.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, departmentId: true } });
  const map: Record<string, { id: string; name: string }[]> = {};
  for (const s of list) (map[s.departmentId] ??= []).push({ id: s.id, name: s.name });
  return map;
}

// Un jeune sans groupe : ses futurs responsables (ceux des sous-groupes) le
// reçoivent en tâche pour l'intégrer. Sans compte, la supervision est prévenue.
export async function askSubgroupLeadersToIntegrate(memberId: string, departmentId: string, createdById?: string | null) {
  const [member, subgroups] = await Promise.all([
    prisma.member.findUnique({ where: { id: memberId }, select: { firstName: true, lastName: true, phone: true } }),
    prisma.departmentSubgroup.findMany({ where: { departmentId }, select: { name: true, leaderMemberId: true } }),
  ]);
  if (!member || !subgroups.length) return;
  const leaders = subgroups.map((s) => s.leaderMemberId).filter((x): x is string => !!x);
  let users = (await prisma.user.findMany({ where: { memberId: { in: leaders } }, select: { id: true } })).map((u) => u.id);
  if (!users.length) users = (await prisma.user.findMany({ where: { role: { in: ["PASTOR", "SUPER_ADMIN"] } }, select: { id: true } })).map((u) => u.id);
  const name = `${member.firstName} ${member.lastName}`.trim();
  const title = `Jeune à intégrer (${subgroups.map((s) => s.name).join(" ou ")}) : ${name}`;
  const fresh = [];
  for (const assigneeId of users) {
    const exists = await prisma.task.findFirst({ where: { assigneeId, title, doneAt: null } });
    if (!exists) fresh.push(assigneeId);
  }
  if (!fresh.length) return;
  await prisma.task.createMany({
    data: fresh.map((assigneeId) => ({
      assigneeId,
      createdById: createdById ?? null,
      dueAt: new Date(Date.now() + 3 * 86400000),
      title,
      description: [
        "N'appartient encore à aucun groupe de la Jeunesse : prenez contact et accueillez-le dans le vôtre.",
        member.phone ? `Téléphone : ${member.phone}` : null,
        `Détail : /departements/${departmentId}#groupes`,
      ].filter(Boolean).join("\n"),
    })),
  });
  await pushTask(fresh, title);
}
