"use server";

import { prisma, type DayOfWeek, type DepartmentEventType } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAccess } from "@/lib/auth";
import { DAYS, EVENT_TYPES, canManageDepartment } from "@/lib/department-programme";

function text(formData: FormData, key: string) {
  const v = String(formData.get(key) ?? "").trim();
  return v === "" ? null : v;
}

// Responsable du département ou rôle avec droit d'écriture.
async function requireManager(departmentId: string) {
  const user = await requireAccess("departements");
  if (!(await canManageDepartment(user, departmentId))) redirect(`/departements/${departmentId}`);
  return user;
}

export async function saveDepartment(formData: FormData) {
  await requireAccess("departements", "edit");
  const id = text(formData, "id");
  const name = text(formData, "name");
  if (!name) redirect(id ? `/departements/${id}` : "/departements");
  const data = { name, description: text(formData, "description") };
  const dept = id
    ? await prisma.department.update({ where: { id }, data })
    : await prisma.department.create({ data });
  revalidatePath("/departements");
  redirect(`/departements/${dept.id}?enregistre=1`);
}

export async function deleteDepartment(formData: FormData) {
  await requireAccess("departements", "edit");
  await prisma.department.delete({ where: { id: String(formData.get("id")) } });
  revalidatePath("/departements");
  redirect("/departements");
}

export async function addDepartmentMember(formData: FormData) {
  const departmentId = String(formData.get("departmentId"));
  await requireManager(departmentId);
  const memberId = text(formData, "memberId");
  if (memberId) {
    const role = text(formData, "role");
    await prisma.departmentMembership.upsert({
      where: { memberId_departmentId: { memberId, departmentId } },
      create: { memberId, departmentId, role },
      update: { role },
    });
  }
  revalidatePath(`/departements/${departmentId}`);
  redirect(`/departements/${departmentId}?enregistre=1`);
}

export async function updateMembershipRole(formData: FormData) {
  const id = String(formData.get("id"));
  const current = await prisma.departmentMembership.findUniqueOrThrow({ where: { id } });
  await requireManager(current.departmentId);
  const ms = await prisma.departmentMembership.update({
    where: { id },
    data: { role: text(formData, "role") },
  });
  revalidatePath(`/departements/${ms.departmentId}`);
  redirect(`/departements/${ms.departmentId}?enregistre=1`);
}

export async function removeDepartmentMember(formData: FormData) {
  const id = String(formData.get("id"));
  const current = await prisma.departmentMembership.findUniqueOrThrow({ where: { id } });
  await requireManager(current.departmentId);
  const ms = await prisma.departmentMembership.delete({ where: { id } });
  revalidatePath(`/departements/${ms.departmentId}`);
  redirect(`/departements/${ms.departmentId}`);
}

export async function saveGroup(formData: FormData) {
  await requireAccess("departements", "edit");
  const id = text(formData, "id");
  const name = text(formData, "name");
  if (!name) redirect("/departements");
  const leaderMemberId = text(formData, "leaderMemberId");
  if (leaderMemberId) {
    // Un membre ne dirige qu'un groupe à la fois.
    await prisma.group.updateMany({
      where: { leaderMemberId, NOT: id ? { id } : undefined },
      data: { leaderMemberId: null },
    });
  }
  const data = { name, neighborhood: text(formData, "neighborhood"), leaderMemberId };
  const group = id
    ? await prisma.group.update({ where: { id }, data })
    : await prisma.group.create({ data });
  revalidatePath("/departements");
  redirect(`/departements/groupes/${group.id}?enregistre=1`);
}

export async function setGroupMember(formData: FormData) {
  await requireAccess("departements", "edit");
  const groupId = String(formData.get("groupId"));
  const memberId = text(formData, "memberId");
  const remove = formData.get("remove") === "1";
  if (memberId) {
    await prisma.member.update({ where: { id: memberId }, data: { groupId: remove ? null : groupId } });
  }
  revalidatePath(`/departements/groupes/${groupId}`);
  redirect(`/departements/groupes/${groupId}`);
}

export async function deleteGroup(formData: FormData) {
  await requireAccess("departements", "edit");
  await prisma.group.delete({ where: { id: String(formData.get("id")) } });
  revalidatePath("/departements");
  redirect("/departements");
}

// Programme récurrent du département (répétitions, prières, nettoyage…).
export async function addDepartmentEvent(formData: FormData) {
  const departmentId = String(formData.get("departmentId"));
  await requireManager(departmentId);
  const title = text(formData, "title");
  const dayOfWeek = text(formData, "dayOfWeek") as DayOfWeek | null;
  const startTime = text(formData, "startTime");
  const endTime = text(formData, "endTime");
  const type = (text(formData, "type") ?? "OTHER") as DepartmentEventType;
  const time = /^\d{2}:\d{2}$/;
  if (!title || !dayOfWeek || !DAYS.some((d) => d.key === dayOfWeek) || !startTime || !time.test(startTime) || (endTime && !time.test(endTime)) || !(type in EVENT_TYPES)) {
    redirect(`/departements/${departmentId}?erreur=programme`);
  }
  await prisma.departmentEvent.create({
    data: { departmentId, title: title!, description: text(formData, "description"), dayOfWeek: dayOfWeek!, startTime: startTime!, endTime, type },
  });
  revalidatePath(`/departements/${departmentId}`);
  redirect(`/departements/${departmentId}?enregistre=1`);
}

export async function deleteDepartmentEvent(formData: FormData) {
  const id = String(formData.get("id"));
  const event = await prisma.departmentEvent.findUniqueOrThrow({ where: { id } });
  await requireManager(event.departmentId);
  await prisma.departmentEvent.delete({ where: { id } });
  revalidatePath(`/departements/${event.departmentId}`);
  redirect(`/departements/${event.departmentId}?enregistre=1`);
}
