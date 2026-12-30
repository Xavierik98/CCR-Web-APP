"use server";

import { prisma } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAccess } from "@/lib/auth";
import { canManageDepartment } from "@/lib/department-programme";

async function requireManager(departmentId: string) {
  const user = await requireAccess("departements");
  if (!(await canManageDepartment(user, departmentId))) redirect(`/departements/${departmentId}/ecodim`);
  return user;
}
const text = (f: FormData, k: string, max = 300) => String(f.get(k) ?? "").trim().slice(0, max) || null;
const back = (id: string) => {
  revalidatePath(`/departements/${id}/ecodim`);
  redirect(`/departements/${id}/ecodim?enregistre=1`);
};

export async function addLesson(formData: FormData) {
  const departmentId = String(formData.get("departmentId"));
  await requireManager(departmentId);
  const title = text(formData, "title", 140);
  if (!title) redirect(`/departements/${departmentId}/ecodim?erreur=titre`);
  const day = text(formData, "plannedFor", 10);
  const last = await prisma.ecodimLesson.aggregate({ where: { departmentId }, _max: { position: true } });
  await prisma.ecodimLesson.create({
    data: {
      departmentId,
      title: title!,
      summary: text(formData, "summary", 600),
      kind: formData.get("kind") === "ACTIVITE" ? "ACTIVITE" : "LECON",
      plannedFor: day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? new Date(`${day}T12:00:00Z`) : null,
      position: (last._max.position ?? 0) + 1,
    },
  });
  back(departmentId);
}

export async function toggleLesson(formData: FormData) {
  const l = await prisma.ecodimLesson.findUniqueOrThrow({ where: { id: String(formData.get("id")) } });
  await requireManager(l.departmentId);
  await prisma.ecodimLesson.update({ where: { id: l.id }, data: { done: !l.done } });
  back(l.departmentId);
}

export async function moveLesson(formData: FormData) {
  const l = await prisma.ecodimLesson.findUniqueOrThrow({ where: { id: String(formData.get("id")) } });
  await requireManager(l.departmentId);
  const up = formData.get("dir") === "up";
  const other = await prisma.ecodimLesson.findFirst({
    where: { departmentId: l.departmentId, position: up ? { lt: l.position } : { gt: l.position } },
    orderBy: { position: up ? "desc" : "asc" },
  });
  if (other) {
    await prisma.$transaction([
      prisma.ecodimLesson.update({ where: { id: l.id }, data: { position: other.position } }),
      prisma.ecodimLesson.update({ where: { id: other.id }, data: { position: l.position } }),
    ]);
  }
  back(l.departmentId);
}

export async function deleteLesson(formData: FormData) {
  const l = await prisma.ecodimLesson.findUniqueOrThrow({ where: { id: String(formData.get("id")) } });
  await requireManager(l.departmentId);
  await prisma.ecodimLesson.deleteMany({ where: { id: l.id } });
  back(l.departmentId);
}

// Niveau d'un enfant à une activité (enregistré dès le choix).
export async function setProgress(lessonId: string, memberId: string, level: string) {
  const l = await prisma.ecodimLesson.findUniqueOrThrow({ where: { id: lessonId } });
  const user = await requireManager(l.departmentId);
  if (!["ACQUIS", "EN_COURS", "A_REVOIR", ""].includes(level)) return { ok: false };
  if (!level) await prisma.ecodimProgress.deleteMany({ where: { lessonId, memberId } });
  else
    await prisma.ecodimProgress.upsert({
      where: { lessonId_memberId: { lessonId, memberId } },
      create: { lessonId, memberId, level, updatedBy: user.email },
      update: { level, updatedBy: user.email },
    });
  revalidatePath(`/departements/${l.departmentId}/ecodim`);
  return { ok: true };
}
