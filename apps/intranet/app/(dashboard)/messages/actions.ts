"use server";

import { safePath } from "@/lib/safe-redirect";
import { prisma } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAccess, requireUser } from "@/lib/auth";
import { reachable, setSiteContact } from "@/lib/site-contact";

export async function toggleMessage(formData: FormData) {
  const user = await requireAccess("messages", "edit");
  const id = String(formData.get("id"));
  // L'état voulu est donné par le bouton : un double appui ne l'inverse pas.
  const done = formData.get("etat") !== "ouvrir";
  await prisma.contactMessage.updateMany({
    where: { id, status: done ? "NEW" : "DONE" },
    data: done ? { status: "DONE", handledAt: new Date(), handledBy: user.email } : { status: "NEW", handledAt: null, handledBy: null },
  });
  revalidatePath("/messages");
  redirect(safePath(formData.get("retour"), "/messages"));
}

// Qui reçoit les messages WhatsApp du site : réservé au super administrateur.
export async function saveSiteContact(formData: FormData) {
  const user = await requireUser();
  if (user.role !== "SUPER_ADMIN") redirect("/messages");
  const member = await prisma.member.findUnique({ where: { id: String(formData.get("memberId") ?? "") }, select: { id: true, phone: true } });
  if (!member || !reachable(member.phone)) redirect("/messages?contact=invalide");
  await setSiteContact(member!.id, user.email);
  revalidatePath("/messages");
  redirect("/messages?contact=ok");
}
