"use server";

import { LEAD_ROLE } from "@/lib/posts";
import { prisma, type NeedStatus } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canEdit, requireAccess } from "@/lib/auth";
import { NEED_STATUS, departmentsFor, readItems } from "@/lib/needs";
import { pushToModule, pushToUsers } from "@/lib/push";

function text(formData: FormData, key: string, max = 500) {
  const v = String(formData.get(key) ?? "").trim().slice(0, max);
  return v === "" ? null : v;
}

function refresh() {
  revalidatePath("/besoins");
  revalidatePath("/tableau-de-bord");
}

// Nouvel état de besoin (ou modification tant qu'il n'est pas traité).
export async function saveNeed(formData: FormData) {
  const user = await requireAccess("besoins");
  const id = text(formData, "id");
  const departmentId = text(formData, "departmentId");
  const allowed = await departmentsFor(user);
  if (!departmentId || !allowed.some((d) => d.id === departmentId)) redirect("/besoins/nouveau?erreur=departement");
  const title = text(formData, "title", 120);
  let items = [] as ReturnType<typeof readItems>;
  try {
    items = readItems(JSON.parse(String(formData.get("items") ?? "[]")));
  } catch {
    items = [];
  }
  if (!title || items.length === 0) redirect(`/besoins/${id ?? "nouveau"}${id ? "?modifier=1&" : "?"}erreur=contenu&departement=${departmentId}`);
  const priced = items.filter((i) => i.unitPrice !== null);
  const total = priced.length ? priced.reduce((s, i) => s + i.quantity * (i.unitPrice ?? 0), 0) : null;
  const day = text(formData, "neededBy", 10);
  const data = {
    departmentId: departmentId!,
    title: title!,
    purpose: text(formData, "purpose", 2000),
    items: items.slice(0, 60),
    total,
    urgent: formData.get("urgent") === "on",
    neededBy: day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? new Date(`${day}T00:00:00Z`) : null,
  };
  if (id) {
    const existing = await prisma.needsStatement.findUniqueOrThrow({ where: { id } });
    if (existing.status !== "SUBMITTED" || (existing.createdBy !== user.email && !canEdit(user.role, "besoins"))) redirect(`/besoins/${id}?erreur=verrouille`);
    await prisma.needsStatement.update({ where: { id }, data });
    refresh();
    redirect(`/besoins/${id}?enregistre=1`);
  }
  const created = await prisma.needsStatement.create({ data: { ...data, createdBy: user.email }, include: { department: { select: { name: true } } } });
  await pushToModule("besoins", { title: "État de besoin à valider", body: `${created.department.name} : ${created.title}`, kind: "besoin", href: `/besoins/${created.id}`, tag: `besoin:${created.id}` }, "edit");
  refresh();
  redirect(`/besoins/${created.id}?envoye=1`);
}

// La réponse arrive dans « Mes tâches » de la personne qui a fait la demande
// et des responsables du département (sauf celui qui décide).
async function notifyDepartment(
  need: { id: string; title: string; status: NeedStatus; decisionNote: string | null; createdBy: string; departmentId: string; department: { name: string } },
  deciderId: string,
) {
  const responsables = await prisma.user.findMany({
    where: { member: { memberships: { some: { departmentId: need.departmentId, ...LEAD_ROLE } } } },
    select: { id: true },
  });
  const requester = await prisma.user.findUnique({ where: { email: need.createdBy }, select: { id: true } });
  const ids = [...new Set([requester?.id, ...responsables.map((r) => r.id)].filter((x): x is string => !!x && x !== deciderId))];
  if (!ids.length) return;
  const label = NEED_STATUS[need.status].label.toLowerCase();
  await prisma.task.createMany({
    data: ids.map((assigneeId) => ({
      assigneeId,
      createdById: deciderId,
      dueAt: new Date(),
      title: `État de besoin ${label} : ${need.title}`,
      description: [
        `Département : ${need.department.name}.`,
        need.decisionNote ? `Motif : ${need.decisionNote}` : null,
        `Détail : /besoins/${need.id}`,
      ].filter(Boolean).join("\n"),
    })),
  });
  await pushToUsers(ids, { title: `État de besoin ${label}`, body: need.title, kind: "decision", href: `/besoins/${need.id}`, tag: `decision:${need.id}` });
}

// Décision du pasteur, de la trésorerie ou du super administrateur.
export async function decideNeed(status: NeedStatus, formData: FormData) {
  const user = await requireAccess("besoins", "edit");
  const id = String(formData.get("id"));
  const note = text(formData, "decisionNote", 1000);
  if (status === "REJECTED" && !note) redirect(`/besoins/${id}?erreur=motif`);
  const need = await prisma.needsStatement.update({
    where: { id },
    data: { status, decisionNote: note, decidedBy: user.email, decidedAt: new Date() },
    include: { department: { select: { name: true } } },
  });
  await notifyDepartment(need, user.id);
  refresh();
  revalidatePath("/mes-taches");
  redirect(`/besoins/${id}?decision=1`);
}

export async function deleteNeed(formData: FormData) {
  const user = await requireAccess("besoins");
  const id = String(formData.get("id"));
  const n = await prisma.needsStatement.findUniqueOrThrow({ where: { id } });
  if (!canEdit(user.role, "besoins") && !(n.createdBy === user.email && n.status === "SUBMITTED")) redirect(`/besoins/${id}?erreur=verrouille`);
  await prisma.needsStatement.deleteMany({ where: { id } });
  refresh();
  redirect("/besoins?supprime=1");
}
