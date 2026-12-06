"use server";

import { prisma } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { canManageAnnouncements, sendDueReminders } from "@/lib/announcements";
import { casablancaToUtc } from "@/lib/programme";

async function requireManager() {
  const user = await requireUser();
  if (!(await canManageAnnouncements(user))) redirect("/tableau-de-bord?erreur=role");
  return user;
}

const text = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max) || null;

export async function saveAnnouncement(formData: FormData) {
  const user = await requireManager();
  const id = text(formData, "id", 40);
  const title = text(formData, "title", 120);
  const body = text(formData, "body", 4000);
  const day = text(formData, "date", 10);
  const time = text(formData, "time", 5);
  const now = !id && formData.get("maintenant") === "1";
  const back = id ? `/annonces/${id}?modifier=1&` : "/annonces?";
  if (!title || !body) redirect(`${back}erreur=contenu`);
  // Texte de modèle pas encore remplacé : « [collez ici le lien Zoom] »…
  if (/\[[^\]]*(collez|nom du|lien|date)[^\]]*\]/i.test(body!)) redirect(`${back}erreur=crochets`);
  if (!now && formData.get("garder") !== "1" && (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !time || !/^\d{2}:\d{2}$/.test(time))) redirect(`${back}erreur=date`);
  const images = ["image1", "image2", "image3", "image4"].map((k) => text(formData, k, 600)).filter((u): u is string => !!u && /^https:\/\//.test(u));
  const audio = text(formData, "audioUrl", 600);
  const audioUrl = audio && /^https:\/\//.test(audio) ? audio : null;
  // Un seul message WhatsApp : une image OU un audio avec le texte en légende.
  if (images.length && audioUrl && !formData.get("image2")) redirect(`${back}erreur=media`);
  // Annonce déjà « à publier » : on ne change que le contenu, pas l'heure.
  if (id && formData.get("garder") === "1") {
    await prisma.announcement.updateMany({ where: { id, status: "REMINDED" }, data: { title: title!, body: body!, images, audioUrl } });
    revalidatePath("/annonces");
    redirect(`/annonces/${id}`);
  }
  const data = { title: title!, body: body!, images, audioUrl, scheduledAt: now ? new Date() : casablancaToUtc(day!, time!), repeatWeekly: !now && formData.get("repeatWeekly") === "on" };
  // Publication immédiate : pas de rappel, on ouvre directement la page.
  if (now) {
    const created = await prisma.announcement.create({ data: { ...data, status: "REMINDED", remindedAt: new Date(), createdBy: user.email } });
    revalidatePath("/annonces");
    redirect(`/annonces/${created.id}`);
  }
  if (id) {
    await prisma.announcement.updateMany({ where: { id, status: "SCHEDULED" }, data });
  } else {
    await prisma.announcement.create({ data: { ...data, createdBy: user.email } });
  }
  // Heure déjà passée : le rappel part tout de suite.
  await sendDueReminders();
  revalidatePath("/annonces");
  redirect("/annonces?enregistre=1");
}

export async function markPublished(id: string) {
  const user = await requireManager();
  await prisma.announcement.updateMany({ where: { id, status: { in: ["SCHEDULED", "REMINDED"] } }, data: { status: "PUBLISHED", publishedAt: new Date(), publishedBy: user.email } });
  // La tâche de publication est cochée pour tout le monde.
  const a = await prisma.announcement.findUnique({ where: { id }, select: { title: true } });
  if (a) await prisma.task.updateMany({ where: { title: `Annonce à publier maintenant : ${a.title}`, doneAt: null, description: { contains: `/annonces/${id}` } }, data: { doneAt: new Date() } });
  revalidatePath("/annonces");
  revalidatePath(`/annonces/${id}`);
  return { ok: true };
}

export async function cancelAnnouncement(formData: FormData) {
  await requireManager();
  const id = String(formData.get("id") ?? "");
  const before = await prisma.announcement.findUnique({ where: { id }, select: { status: true } });
  // Retirer : aussi une annonce déjà publiée (elle disparaît de la liste).
  await prisma.announcement.updateMany({ where: { id, status: { in: ["SCHEDULED", "REMINDED", "PUBLISHED"] } }, data: { status: "CANCELLED" } });
  revalidatePath("/annonces");
  redirect(before?.status === "PUBLISHED" ? "/annonces?retiree=1" : "/annonces?annule=1");
}
