import { prisma } from "@ccr/database";
import { canEdit, type CurrentUser } from "./auth";

// Demandes « Rejoindre ce département » envoyées depuis le site. Elles
// arrivent chez le responsable (et son adjoint), sur la page du département,
// et restent visibles dans « Messages du site ».
export const JOIN_SUBJECT = "Rejoindre le département";

// Départements dont la personne est responsable ou adjointe.
export async function ledDepartments(user: CurrentUser) {
  const account = await prisma.user.findUnique({ where: { id: user.id }, select: { memberId: true } });
  if (!account?.memberId) return [];
  const rows = await prisma.departmentMembership.findMany({
    where: { memberId: account.memberId, OR: [{ role: { startsWith: "Responsable", mode: "insensitive" } }, { role: { startsWith: "Adjoint", mode: "insensitive" } }] },
    select: { department: { select: { id: true, name: true } } },
  });
  return rows.map((r) => r.department);
}

export async function canAnswerJoin(user: CurrentUser, departmentId: string) {
  return canEdit(user.role, "departements") || (await ledDepartments(user)).some((d) => d.id === departmentId);
}

export function joinRequests(departmentNames: string[], since?: Date) {
  if (!departmentNames.length) return Promise.resolve([]);
  return prisma.contactMessage.findMany({
    where: { status: "NEW", subject: JOIN_SUBJECT, department: { in: departmentNames }, ...(since ? { createdAt: { gte: since } } : {}) },
    orderBy: { createdAt: "asc" },
    take: 50,
  });
}
