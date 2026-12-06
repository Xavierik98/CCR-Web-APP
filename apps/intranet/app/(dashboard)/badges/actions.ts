"use server";

import { prisma } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { canEdit, requireUser } from "@/lib/auth";
import { canManageDepartment } from "@/lib/department-programme";
import { uploadPhoto } from "@/lib/photo-upload";

// Photo ajoutée directement (badges du département, badge, fiche membre) :
// enregistrée aussitôt, sans validation. Réservé à la gestion des membres,
// aux responsables d'un département du membre et à la personne elle-même.
export async function setMemberPhoto(memberId: string, dataUrl: string | null): Promise<{ ok: boolean; error?: string }> {
  const user = await requireUser();
  const depts = await prisma.departmentMembership.findMany({ where: { memberId }, select: { departmentId: true } });
  const account = await prisma.user.findUnique({ where: { id: user.id }, select: { memberId: true } });
  let allowed = canEdit(user.role, "membres") || account?.memberId === memberId;
  for (const d of depts) if (!allowed) allowed = await canManageDepartment(user, d.departmentId);
  if (!allowed) return { ok: false, error: "droit" };
  const photoUrl = dataUrl ? await uploadPhoto(dataUrl) : null;
  if (dataUrl && !photoUrl) return { ok: false, error: "envoi" };
  await prisma.member.update({ where: { id: memberId }, data: { photoUrl } });
  revalidatePath("/badges");
  revalidatePath("/mon-badge");
  revalidatePath(`/membres/${memberId}`);
  return { ok: true };
}
