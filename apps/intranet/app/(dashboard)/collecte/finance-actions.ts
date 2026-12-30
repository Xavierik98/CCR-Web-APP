"use server";

import { prisma, type CollectionService } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAccess } from "@/lib/auth";

function text(formData: FormData, key: string, max = 300) {
  const v = String(formData.get(key) ?? "").trim().slice(0, max);
  return v === "" ? null : v;
}
function money(formData: FormData, key: string) {
  const v = text(formData, key, 30)?.replace(/\s/g, "").replace(",", ".");
  const n = v ? Number(v) : 0;
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}
function day(formData: FormData, key: string) {
  const v = text(formData, key, 10);
  return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T12:00:00Z`) : null;
}
const SERVICES = ["SUNDAY", "TUESDAY", "FRIDAY", "OTHER"];

function refresh() {
  revalidatePath("/collecte/offrandes");
  revalidatePath("/collecte/depenses");
  revalidatePath("/collecte/bilan");
  revalidatePath("/besoins");
}

// Offrandes, dîmes et autres dons recueillis à un rassemblement.
export async function saveCollection(formData: FormData) {
  const user = await requireAccess("collecte", "edit");
  const id = text(formData, "id");
  const date = day(formData, "date");
  const service = text(formData, "service") ?? "OTHER";
  const offering = money(formData, "offering");
  const tithe = money(formData, "tithe");
  const other = money(formData, "other");
  if (!date || [offering, tithe, other].some(Number.isNaN) || offering + tithe + other <= 0) redirect("/collecte/offrandes?erreur=montant");
  const data = {
    date: date!,
    service: (SERVICES.includes(service) ? service : "OTHER") as CollectionService,
    label: text(formData, "label", 80),
    offering,
    tithe,
    other,
    countedBy: text(formData, "countedBy", 200),
    note: text(formData, "note", 500),
  };
  if (id) await prisma.serviceCollection.update({ where: { id }, data });
  else await prisma.serviceCollection.create({ data: { ...data, recordedBy: user.email } });
  refresh();
  redirect("/collecte/offrandes?enregistre=1");
}

export async function deleteCollection(formData: FormData) {
  await requireAccess("collecte", "edit");
  await prisma.serviceCollection.deleteMany({ where: { id: String(formData.get("id")) } });
  refresh();
  redirect("/collecte/offrandes?supprime=1");
}

// Dépense effectuée (achat, paiement), liée si besoin à un état de besoin.
export async function saveExpense(formData: FormData) {
  const user = await requireAccess("collecte", "edit");
  const date = day(formData, "spentAt");
  const amount = money(formData, "amount");
  const label = text(formData, "label", 160);
  const needId = text(formData, "needId");
  const back = needId ? `/besoins/${needId}` : "/collecte/depenses";
  if (!date || !label || Number.isNaN(amount) || amount <= 0) redirect(`${back}?erreur=depense`);
  const need = needId ? await prisma.needsStatement.findUnique({ where: { id: needId }, select: { departmentId: true } }) : null;
  const receipt = text(formData, "receiptUrl", 1000);
  await prisma.expense.create({
    data: {
      spentAt: date!,
      label: label!,
      amount,
      paidTo: text(formData, "paidTo", 120),
      receiptUrl: receipt && /^https?:\/\//.test(receipt) ? receipt : null,
      needId: need ? needId : null,
      departmentId: need?.departmentId ?? text(formData, "departmentId"),
      note: text(formData, "note", 500),
      recordedBy: user.email,
    },
  });
  refresh();
  redirect(`${back}?depense=1`);
}

export async function deleteExpense(formData: FormData) {
  await requireAccess("collecte", "edit");
  const e = await prisma.expense.delete({ where: { id: String(formData.get("id")) } });
  refresh();
  redirect(e.needId && formData.get("retour") === "besoin" ? `/besoins/${e.needId}` : "/collecte/depenses?supprime=1");
}
