import { prisma, type DayOfWeek, type DepartmentEvent } from "@ccr/database";
import { canEdit, type CurrentUser } from "./auth";
import { LEAD_ROLE } from "./posts";

export const DAYS: { key: DayOfWeek; label: string; ics: string }[] = [
  { key: "MONDAY", label: "Lundi", ics: "MO" },
  { key: "TUESDAY", label: "Mardi", ics: "TU" },
  { key: "WEDNESDAY", label: "Mercredi", ics: "WE" },
  { key: "THURSDAY", label: "Jeudi", ics: "TH" },
  { key: "FRIDAY", label: "Vendredi", ics: "FR" },
  { key: "SATURDAY", label: "Samedi", ics: "SA" },
  { key: "SUNDAY", label: "Dimanche", ics: "SU" },
];
export const dayLabel = (d: DayOfWeek) => DAYS.find((x) => x.key === d)?.label ?? d;

export const EVENT_TYPES = { REHEARSAL: "Répétition", PRAYER: "Prière", CLEANING: "Nettoyage", ANNOUNCEMENT: "Annonce", OTHER: "Autre" } as const;

// La table des événements a été ajoutée par un script à exécuter dans
// Supabase : tant qu'elle manque, la page reste utilisable sans programme.
export async function loadDepartmentEvents(departmentId: string): Promise<{ events: DepartmentEvent[]; available: boolean }> {
  try {
    const events = await prisma.departmentEvent.findMany({ where: { departmentId, isActive: true } });
    const order = (e: DepartmentEvent) => DAYS.findIndex((d) => d.key === e.dayOfWeek) * 10000 + Number(e.startTime.replace(":", ""));
    return { events: events.sort((a, b) => order(a) - order(b)), available: true };
  } catch {
    return { events: [], available: false };
  }
}

// Gère le programme et les rôles : rôles avec droit d'écriture sur les
// départements, ou responsable de ce département.
export async function canManageDepartment(user: CurrentUser, departmentId: string) {
  if (canEdit(user.role, "departements")) return true;
  const account = await prisma.user.findUnique({ where: { id: user.id }, select: { memberId: true } });
  if (!account?.memberId) return false;
  const lead = await prisma.departmentMembership.findFirst({
    where: { departmentId, memberId: account.memberId, ...LEAD_ROLE },
  });
  return !!lead;
}

const when = (e: Pick<DepartmentEvent, "dayOfWeek" | "startTime" | "endTime">) =>
  `${dayLabel(e.dayOfWeek).toLowerCase()} de ${e.startTime.replace(":", "h")}${e.endTime ? ` à ${e.endTime.replace(":", "h")}` : ""}`;

export function eventWhen(e: Pick<DepartmentEvent, "dayOfWeek" | "startTime" | "endTime">) {
  return when(e);
}

// Message WhatsApp prêt à envoyer à l'équipe.
export function announcement(departmentName: string, e: Pick<DepartmentEvent, "title" | "description" | "dayOfWeek" | "startTime" | "endTime">) {
  return [
    `Bonjour à toute l'équipe ${departmentName} !`,
    "",
    `Petit rappel : *${e.title}* ce ${when(e)}.`,
    ...(e.description ? ["", e.description] : []),
    "",
    "Merci de confirmer votre présence en répondant à ce message.",
    "Que Dieu vous bénisse !",
  ].join("\n");
}

const escape = (v: string) => v.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, (c) => `\\${c}`);

// Agenda (.ics) : chaque événement se répète chaque semaine, heure de Casablanca.
export function programmeIcs(departmentName: string, events: DepartmentEvent[]) {
  const now = new Date();
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//CCR Casablanca//Intranet//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escape(`Programme ${departmentName}`)}`,
    "X-WR-TIMEZONE:Africa/Casablanca",
  ];
  for (const e of events) {
    const day = DAYS.findIndex((d) => d.key === e.dayOfWeek);
    const target = (day + 1) % 7;
    const first = new Date(now);
    first.setUTCDate(now.getUTCDate() + ((target - now.getUTCDay() + 7) % 7));
    const ymd = first.toISOString().slice(0, 10).replace(/-/g, "");
    const hm = (t: string) => `${t.replace(":", "")}00`;
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.id}@ccr-casablanca`,
      `DTSTAMP:${now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`,
      `DTSTART;TZID=Africa/Casablanca:${ymd}T${hm(e.startTime)}`,
      `DTEND;TZID=Africa/Casablanca:${ymd}T${hm(e.endTime ?? e.startTime)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${DAYS[day].ics}`,
      `SUMMARY:${escape(e.title)}`,
      ...(e.description ? [`DESCRIPTION:${escape(e.description)}`] : []),
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escape(e.title)}`,
      "TRIGGER:-PT2H",
      "END:VALARM",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

// Rôles qui voient tous les départements ; les autres ne voient que ceux où
// leur fiche membre est inscrite.
const SEES_ALL_DEPARTMENTS = ["SUPER_ADMIN", "PASTOR", "ADMIN", "SECRETARY", "TREASURER"];

export async function visibleDepartmentIds(user: CurrentUser): Promise<string[] | "all"> {
  if (SEES_ALL_DEPARTMENTS.includes(user.role)) return "all";
  const account = await prisma.user.findUnique({ where: { id: user.id }, select: { memberId: true } });
  if (!account?.memberId) return [];
  const rows = await prisma.departmentMembership.findMany({ where: { memberId: account.memberId }, select: { departmentId: true } });
  return rows.map((r) => r.departmentId);
}
