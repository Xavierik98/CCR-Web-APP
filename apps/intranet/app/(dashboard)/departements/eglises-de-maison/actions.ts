"use server";

import { prisma } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAccess } from "@/lib/auth";
import { withPosts } from "@/lib/posts";

const text = (formData: FormData, key: string, max = 200) => {
  const v = String(formData.get(key) ?? "").trim().slice(0, max);
  return v === "" ? null : v;
};

// Rassemblement de maison : quartier, responsable, à vérifier, jour et lieu.
export async function saveHouseChurch(formData: FormData) {
  await requireAccess("departements", "edit");
  const id = text(formData, "id");
  const neighborhood = text(formData, "neighborhood", 80);
  if (!neighborhood) redirect("/departements/eglises-de-maison?erreur=quartier");
  const leaderId = text(formData, "leaderId");
  const data = {
    neighborhood: neighborhood!,
    leaderId,
    toVerify: formData.get("toVerify") === "on",
    meetingInfo: text(formData, "meetingInfo", 200),
    notes: text(formData, "notes", 500),
  };
  // La fiche du responsable (et celle du précédent) suit ce changement.
  const old = await prisma.houseChurch.findFirst({ where: id ? { id } : { neighborhood: data.neighborhood }, select: { leaderId: true } });
  await withPosts([leaderId, old?.leaderId], async () => {
    if (id) await prisma.houseChurch.update({ where: { id }, data });
    else await prisma.houseChurch.upsert({ where: { neighborhood: data.neighborhood }, create: data, update: data });
  });
  revalidatePath("/departements/eglises-de-maison");
  redirect("/departements/eglises-de-maison?enregistre=1");
}

export async function deleteHouseChurch(formData: FormData) {
  await requireAccess("departements", "edit");
  const id = String(formData.get("id"));
  const old = await prisma.houseChurch.findUnique({ where: { id }, select: { leaderId: true } });
  await withPosts([old?.leaderId], () => prisma.houseChurch.deleteMany({ where: { id } }));
  revalidatePath("/departements/eglises-de-maison");
  redirect("/departements/eglises-de-maison");
}
