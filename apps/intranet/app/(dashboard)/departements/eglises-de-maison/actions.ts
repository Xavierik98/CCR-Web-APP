"use server";

import { prisma } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAccess } from "@/lib/auth";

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
  if (id) await prisma.houseChurch.update({ where: { id }, data });
  else await prisma.houseChurch.upsert({ where: { neighborhood: data.neighborhood }, create: data, update: data });
  // Le responsable porte la fonction « Responsable de rassemblement de maison ».
  if (leaderId) {
    const m = await prisma.member.findUnique({ where: { id: leaderId }, select: { functions: true } });
    if (m && !m.functions.includes("Responsable de rassemblement de maison")) {
      await prisma.member.update({ where: { id: leaderId }, data: { functions: [...m.functions, "Responsable de rassemblement de maison"] } });
    }
  }
  revalidatePath("/departements/eglises-de-maison");
  redirect("/departements/eglises-de-maison?enregistre=1");
}

export async function deleteHouseChurch(formData: FormData) {
  await requireAccess("departements", "edit");
  await prisma.houseChurch.deleteMany({ where: { id: String(formData.get("id")) } });
  revalidatePath("/departements/eglises-de-maison");
  redirect("/departements/eglises-de-maison");
}
