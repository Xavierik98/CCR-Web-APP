import { prisma } from "@ccr/database";
import { canEdit, type CurrentUser } from "./auth";
import { pushToUsers } from "./push";

const COMMUNICATION = { contains: "communication", mode: "insensitive" as const };

// Le responsable du département Communication (et son adjoint) gère les
// annonces, en plus des rôles qui gèrent les actualités.
export async function isCommunicationLead(user: CurrentUser) {
  const u = await prisma.user.findUnique({
    where: { id: user.id },
    select: { member: { select: { memberships: { where: { department: { name: COMMUNICATION } }, select: { role: true } } } } },
  });
  return !!u?.member?.memberships.some((m) => /^(responsable|adjoint)/i.test(m.role ?? ""));
}

export async function canManageAnnouncements(user: CurrentUser) {
  return canEdit(user.role, "actualites") || (await isCommunicationLead(user));
}

// Qui publie : le(s) responsable(s) Communication avec un compte ; à défaut le
// rôle Présences (communication), puis le super administrateur.
export async function publishers() {
  const leads = await prisma.user.findMany({
    where: { member: { memberships: { some: { department: { name: COMMUNICATION }, role: { startsWith: "Responsable", mode: "insensitive" } } } } },
    select: { id: true },
  });
  if (leads.length) return leads.map((u) => u.id);
  const comm = await prisma.user.findMany({ where: { role: "COMMUNICATION" }, select: { id: true } });
  if (comm.length) return comm.map((u) => u.id);
  return (await prisma.user.findMany({ where: { role: "SUPER_ADMIN" }, select: { id: true } })).map((u) => u.id);
}

const when = (d: Date) =>
  d.toLocaleString("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Casablanca" });

// À l'heure prévue : tâche et notification au responsable Communication.
// Une annonce répétée chaque semaine programme aussitôt la suivante.
export async function sendDueReminders(now = new Date()) {
  const due = await prisma.announcement.findMany({ where: { status: "SCHEDULED", scheduledAt: { lte: now } }, orderBy: { scheduledAt: "asc" } });
  if (!due.length) return 0;
  const ids = await publishers();
  for (const a of due) {
    // Réservation atomique : une seule exécution traite l'annonce.
    const claimed = await prisma.announcement.updateMany({ where: { id: a.id, status: "SCHEDULED" }, data: { status: "REMINDED", remindedAt: new Date() } });
    if (!claimed.count) continue;
    if (ids.length) {
      await prisma.task.createMany({
        data: ids.map((assigneeId) => ({
          assigneeId,
          dueAt: new Date(),
          title: `Annonce à publier maintenant : ${a.title}`,
          description: [`Prévue le ${when(a.scheduledAt)}, dans le canal d'annonces de la communauté WhatsApp.`, `Détail : /annonces/${a.id}`].join("\n"),
        })),
      });
      await pushToUsers(ids, { title: "Annonce à publier maintenant", body: a.title, href: `/annonces/${a.id}`, tag: `annonce:${a.id}` });
    }
    if (a.repeatWeekly) {
      await prisma.announcement.create({
        data: { title: a.title, body: a.body, images: a.images, audioUrl: a.audioUrl, repeatWeekly: true, createdBy: a.createdBy, scheduledAt: new Date(a.scheduledAt.getTime() + 7 * 86400000) },
      });
    }
  }
  return due.length;
}
