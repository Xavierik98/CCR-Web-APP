"use server";

import { prisma } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canEdit, requireUser } from "@/lib/auth";
import { newCertificateCode } from "@/lib/certificates";

async function requireIssuer() {
  const user = await requireUser();
  if (!canEdit(user.role, "actualites")) redirect("/tableau-de-bord?erreur=role");
  return user;
}

// Crée les certificats d'un événement : un par ligne (nom de la personne).
export async function issueCertificates(formData: FormData) {
  const user = await requireIssuer();
  const eventName = String(formData.get("eventName") ?? "").trim().slice(0, 120);
  const day = String(formData.get("eventDate") ?? "");
  const mention = String(formData.get("mention") ?? "").trim().slice(0, 80) || "Participation";
  const names = [...new Set(String(formData.get("names") ?? "").split(/\r?\n/).map((n) => n.trim().replace(/\s+/g, " ")).filter((n) => n.length >= 2))].slice(0, 300);
  if (!eventName || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !names.length) redirect("/certificats?erreur=champs");
  const eventDate = new Date(`${day}T12:00:00Z`);
  for (const recipientName of names) {
    const code = await newCertificateCode(eventName, eventDate);
    await prisma.certificate.create({ data: { code, recipientName: recipientName.slice(0, 120), eventName, eventDate, mention, issuedBy: user.email } });
  }
  revalidatePath("/certificats");
  redirect(`/certificats?cree=${names.length}`);
}

export async function toggleRevoked(formData: FormData) {
  await requireIssuer();
  const c = await prisma.certificate.findUniqueOrThrow({ where: { id: String(formData.get("id")) } });
  await prisma.certificate.update({ where: { id: c.id }, data: { revokedAt: c.revokedAt ? null : new Date() } });
  revalidatePath("/certificats");
  redirect("/certificats?enregistre=1");
}
