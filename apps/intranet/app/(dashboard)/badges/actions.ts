"use server";

import { prisma } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canEdit, requireUser } from "@/lib/auth";
import { canManageDepartment } from "@/lib/department-programme";

// Photo du badge : le responsable du département ou la gestion des membres.
export async function saveBadgePhoto(formData: FormData) {
  const user = await requireUser();
  const membershipId = String(formData.get("membershipId") ?? "");
  const ms = await prisma.departmentMembership.findUnique({ where: { id: membershipId }, select: { memberId: true, departmentId: true } });
  if (!ms) redirect("/badges");
  if (!canEdit(user.role, "membres") && !(await canManageDepartment(user, ms!.departmentId))) redirect(`/badges/${membershipId}?erreur=droit`);
  const url = String(formData.get("photoUrl") ?? "").trim();
  await prisma.member.update({ where: { id: ms!.memberId }, data: { photoUrl: /^https:\/\//.test(url) ? url : null } });
  revalidatePath(`/badges/${membershipId}`);
  redirect(`/badges/${membershipId}?photo=1`);
}
