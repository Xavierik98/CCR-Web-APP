"use server";

import { safePath } from "@/lib/safe-redirect";
import { prisma } from "@ccr/database";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canEdit, requireAccess, requireUser } from "@/lib/auth";
import { casablancaToUtc } from "@/lib/programme";
import { pushTask, pushToUsers } from "@/lib/push";
import { isSharedTask } from "@/lib/task-links";

function text(formData: FormData, key: string, max = 500) {
  const v = String(formData.get(key) ?? "").trim().slice(0, max);
  return v === "" ? null : v;
}

function refresh() {
  revalidatePath("/taches");
  revalidatePath("/mes-taches");
  revalidatePath("/tableau-de-bord");
}

export async function createTask(formData: FormData) {
  const user = await requireAccess("taches", "edit");
  const title = text(formData, "title", 160);
  const assigneeId = text(formData, "assigneeId");
  const day = text(formData, "date", 10);
  const time = text(formData, "time", 5) ?? "09:00";
  if (!title || !assigneeId || !day || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{2}:\d{2}$/.test(time)) {
    redirect("/taches?erreur=champs");
  }
  // Heure saisie à Casablanca, convertie selon le fuseau en vigueur ce jour-là.
  await prisma.task.create({
    data: {
      title,
      description: text(formData, "description", 2000),
      dueAt: casablancaToUtc(day, time),
      assigneeId,
      createdById: user.id,
    },
  });
  await pushTask([assigneeId], title!);
  refresh();
  redirect("/taches?cree=1");
}

// La personne assignée, ou un rôle qui attribue les tâches, peut cocher
// « fait » ou la rouvrir. Le bouton dit l'état voulu : un double appui ne
// rouvre plus une tâche qu'on vient de terminer.
export async function toggleTask(formData: FormData) {
  const user = await requireUser();
  const id = String(formData.get("id"));
  const back = String(formData.get("retour") ?? "/mes-taches");
  const target = safePath(back, "/mes-taches");
  const to = (query: string) => redirect(`${target}${target.includes("?") ? "&" : "?"}${query}`);
  const task = await prisma.task.findUnique({ where: { id }, include: { assignee: { select: { email: true, member: { select: { firstName: true, lastName: true } } } } } });
  // Supprimée entre-temps.
  if (!task) redirect(target);
  if (task.assigneeId !== user.id && !canEdit(user.role, "taches")) redirect("/tableau-de-bord?erreur=role");
  const done = formData.get("etat") !== "ouvrir";
  const { count } = await prisma.task.updateMany({ where: { id, doneAt: done ? null : { not: null } }, data: { doneAt: done ? new Date() : null } });
  if (count && done) {
    // La même tâche automatique chez d'autres responsables n'a plus d'objet.
    if (isSharedTask(task.title)) await prisma.task.updateMany({ where: { title: task.title, description: task.description, doneAt: null }, data: { doneAt: new Date() } });
    // La personne qui l'a confiée est prévenue.
    if (task.createdById && task.createdById !== user.id && !isSharedTask(task.title)) {
      const who = task.assignee.member ? `${task.assignee.member.firstName} ${task.assignee.member.lastName}`.trim() : task.assignee.email;
      await pushToUsers([task.createdById], { title: "Tâche terminée", body: `${task.title} (${who})`, kind: "terminee", href: "/taches?vue=faites", tag: `tache:${task.id}` });
    }
  }
  refresh();
  to(done ? `faite=${task.id}` : "rouverte=1");
}

// Corriger une tâche déjà confiée : intitulé, détails, échéance, personne.
export async function updateTask(formData: FormData) {
  await requireAccess("taches", "edit");
  const id = String(formData.get("id"));
  const title = text(formData, "title", 160);
  const assigneeId = text(formData, "assigneeId");
  const day = text(formData, "date", 10);
  const time = text(formData, "time", 5) ?? "09:00";
  if (!title || !assigneeId || !day || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{2}:\d{2}$/.test(time)) redirect("/taches?erreur=champs");
  const [before, person] = await Promise.all([
    prisma.task.findUnique({ where: { id }, select: { assigneeId: true } }),
    prisma.user.findUnique({ where: { id: assigneeId! }, select: { id: true } }),
  ]);
  if (!before || !person) redirect("/taches?erreur=champs");
  await prisma.task.update({ where: { id }, data: { title: title!, description: text(formData, "description", 2000), dueAt: casablancaToUtc(day!, time), assigneeId: assigneeId! } });
  if (before!.assigneeId !== assigneeId) await pushTask([assigneeId], title!);
  refresh();
  redirect("/taches?modifie=1");
}

export async function deleteTask(formData: FormData) {
  await requireAccess("taches", "edit");
  await prisma.task.deleteMany({ where: { id: String(formData.get("id")) } });
  refresh();
  redirect("/taches?supprime=1");
}

// Crée (ou renouvelle) le lien secret d'abonnement à l'agenda personnel.
export async function renewCalendarToken() {
  const user = await requireUser();
  await prisma.user.update({ where: { id: user.id }, data: { calendarToken: randomBytes(24).toString("base64url") } });
  revalidatePath("/mes-taches");
  redirect("/mes-taches?agenda=1");
}
