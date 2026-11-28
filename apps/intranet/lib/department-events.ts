import { prisma } from "@ccr/database";
import { sendEmail } from "./notify";
import { sendWhatsApp } from "./whatsapp";

export const DAY_NAMES: Record<string, string> = {
  MONDAY: "lundi",
  TUESDAY: "mardi",
  WEDNESDAY: "mercredi",
  THURSDAY: "jeudi",
  FRIDAY: "vendredi",
  SATURDAY: "samedi",
  SUNDAY: "dimanche",
};

export async function getTodayEvents() {
  const days: Array<"SUNDAY" | "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY"> = [
    "SUNDAY",
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
  ];
  const today = new Date();
  const dayOfWeek = days[today.getUTCDay()];

  return prisma.departmentEvent.findMany({
    where: { dayOfWeek, isActive: true },
    include: { department: { include: { memberships: { include: { member: true } } } } },
  });
}

export async function notifyDepartmentEvent(event: {
  id: string;
  title: string;
  startTime: string;
  endTime?: string | null;
  department: {
    name: string;
    memberships: Array<{
      role?: string | null;
      member: { email?: string | null; phone?: string | null; firstName: string; lastName: string };
    }>;
  };
  notifyLeads: boolean;
  notifyAllMembers: boolean;
}) {
  const leads = event.department.memberships.filter(
    (m) => m.role && ["Responsable", "Lead", "Responsable des chantres"].includes(m.role)
  );

  const recipients = event.notifyAllMembers ? event.department.memberships : leads;

  if (recipients.length === 0) return { ok: false, error: "Aucun destinataire" };

  const timeRange = event.endTime ? `${event.startTime}-${event.endTime}` : event.startTime;
  const subject = `Rappel : ${event.title}`;
  const text = [
    `Rappel : ${event.title}`,
    `Département : ${event.department.name}`,
    `Heure : ${timeRange}`,
    event.department.name === "Louange" && event.startTime === "19:00"
      ? "En ligne (WhatsApp ou lien)."
      : "",
  ]
    .filter(Boolean)
    .join("\n");

  const emails = recipients.map((r) => r.member.email).filter((e) => e) as string[];
  const whatsappUsers = recipients
    .map((r) => r.member.phone)
    .filter((p) => p) as string[];

  const results = await Promise.all([
    emails.length > 0 ? sendEmail(emails, subject, text) : { ok: false },
    whatsappUsers.length > 0 ? sendWhatsAppBulk(whatsappUsers, text) : { ok: false },
  ]);

  return { email: results[0].ok, whatsapp: results[1].ok };
}

async function sendWhatsAppBulk(phones: string[], message: string) {
  // Placeholder : intégration WhatsApp réelle à faire
  // Pour l'instant, on retourne ok
  if (phones.length === 0) return { ok: false };
  console.log(`[WhatsApp] À envoyer à ${phones.length} numéros : ${message.substring(0, 50)}...`);
  return { ok: true };
}
