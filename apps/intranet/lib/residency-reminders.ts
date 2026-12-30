import { prisma, type Role } from "@ccr/database";
import { ROLE_LABELS, canEdit } from "./auth";
import { pushTask } from "./push";
import { residencyAlerts } from "./residency";

const PREFIX = "Cartes de séjour à suivre";

// Chaque semaine : une tâche aux personnes qui tiennent les dossiers quand des
// cartes expirent, sont expirées ou qu'une demande n'avance plus. Le message
// donne un nombre, jamais un nom : une notification s'affiche écran verrouillé.
export async function remindResidency() {
  const records = await prisma.socialSupportRecord.findMany({ where: { member: { membershipStatus: "ACTIVE" } } });
  const n = records.filter((r) => residencyAlerts(r).some((a) => ["expire", "bientot", "stagne"].includes(a.key))).length;
  if (!n) return 0;
  const roles = (Object.keys(ROLE_LABELS) as Role[]).filter((r) => canEdit(r, "sejour"));
  const users = await prisma.user.findMany({ where: { role: { in: roles } }, select: { id: true, tasks: { where: { title: { startsWith: PREFIX }, doneAt: null }, select: { id: true }, take: 1 } } });
  // Pas de seconde tâche tant que la précédente est ouverte.
  const fresh = users.filter((u) => !u.tasks.length).map((u) => u.id);
  if (!fresh.length) return 0;
  const title = `${PREFIX} : ${n}`;
  await prisma.task.createMany({
    data: fresh.map((assigneeId) => ({ assigneeId, title, dueAt: new Date(Date.now() + 5 * 86400000), description: "Cartes expirées ou bientôt expirées, demandes sans avancée.\nDétail : /dossiers-sejour?vue=alertes" })),
  });
  await pushTask(fresh, title);
  return n;
}
