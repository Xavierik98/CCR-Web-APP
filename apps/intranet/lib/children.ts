import { prisma } from "@ccr/database";
import { canEdit, canView, type CurrentUser } from "./auth";

// Enfants de l'Écodim : leur responsable (et son adjoint) pointe leur
// présence et tient à jour leurs noms et leurs parents, sans avoir accès au
// reste des présences ni aux fiches des adultes.

export async function ecodimDepartment() {
  return prisma.department.findFirst({ where: { name: { contains: "codim", mode: "insensitive" } }, select: { id: true, name: true } });
}

// Responsable ou adjoint de l'Écodim (rôle dans le département).
export async function isChildrenKeeper(user: CurrentUser) {
  const account = await prisma.user.findUnique({ where: { id: user.id }, select: { memberId: true } });
  if (!account?.memberId) return false;
  const n = await prisma.departmentMembership.count({
    where: {
      memberId: account.memberId,
      department: { name: { contains: "codim", mode: "insensitive" } },
      OR: [{ role: { startsWith: "Responsable", mode: "insensitive" } }, { role: { startsWith: "Adjoint", mode: "insensitive" } }],
    },
  });
  return n > 0;
}

export type AttendanceScope = { view: boolean; edit: boolean; childrenOnly: boolean };

// Qui voit et pointe quoi dans les présences.
export async function attendanceScope(user: CurrentUser): Promise<AttendanceScope> {
  if (canEdit(user.role, "presences")) return { view: true, edit: true, childrenOnly: false };
  if (await isChildrenKeeper(user)) return { view: true, edit: true, childrenOnly: true };
  if (canView(user.role, "presences")) return { view: true, edit: false, childrenOnly: false };
  return { view: false, edit: false, childrenOnly: false };
}

// Peut modifier la fiche d'un enfant (noms, naissance, parent).
export async function canEditChildren(user: CurrentUser) {
  return canEdit(user.role, "membres") || (await isChildrenKeeper(user));
}
