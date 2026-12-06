import { prisma } from "@ccr/database";
import type { CurrentUser } from "./auth";
import { pushToUsers } from "./push";

const COMMUNICATION = { contains: "communication", mode: "insensitive" as const };

// Les annonces WhatsApp appartiennent au département Communication et Média :
// seuls ses membres (avec un compte) les voient et les publient, quel que
// soit leur rôle dans l'intranet.
export async function isCommunicationMember(user: CurrentUser) {
  const n = await prisma.departmentMembership.count({ where: { department: { name: COMMUNICATION }, member: { user: { id: user.id } } } });
  return n > 0;
}

export async function isCommunicationLead(user: CurrentUser) {
  const u = await prisma.user.findUnique({
    where: { id: user.id },
    select: { member: { select: { memberships: { where: { department: { name: COMMUNICATION } }, select: { role: true } } } } },
  });
  return !!u?.member?.memberships.some((m) => /^(responsable|adjoint)/i.test(m.role ?? ""));
}

export const canManageAnnouncements = isCommunicationMember;

// Qui est prévenu à l'heure prévue : le responsable et l'adjoint
// Communication qui ont un compte ; à défaut, tous les membres de la COM.
export async function publishers() {
  const com = await prisma.user.findMany({
    where: { member: { memberships: { some: { department: { name: COMMUNICATION } } } } },
    select: { id: true, member: { select: { memberships: { where: { department: { name: COMMUNICATION } }, select: { role: true } } } } },
  });
  const leads = com.filter((u) => u.member?.memberships.some((m) => /^(responsable|adjoint)/i.test(m.role ?? "")));
  return (leads.length ? leads : com).map((u) => u.id);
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
