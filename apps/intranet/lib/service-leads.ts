import { prisma } from "@ccr/database";
import { casablancaToday } from "./programme";

// Rassemblements où un lead dirige les chants : dimanche, mardi et vendredi.
export const LEAD_SLOTS = [
  { dow: 0, label: "Dimanche", time: "10:30", rassemblement: "Rassemblement dominical" },
  { dow: 2, label: "Mardi", time: "19:30", rassemblement: "Rassemblement du mardi" },
  { dow: 5, label: "Vendredi", time: "19:30", rassemblement: "Rassemblement de délivrance" },
] as const;

export type ServiceDay = { day: string; label: string; time: string; rassemblement: string; date: string };

const fmt = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

// Prochains rassemblements à pourvoir, à partir d'aujourd'hui (heure de Casablanca).
export function upcomingServiceDays(count = 6): ServiceDay[] {
  const out: ServiceDay[] = [];
  const d = new Date(`${casablancaToday()}T12:00:00Z`);
  while (out.length < count) {
    const slot = LEAD_SLOTS.find((s) => s.dow === d.getUTCDay());
    if (slot) {
      const day = d.toISOString().slice(0, 10);
      out.push({ day, label: slot.label, time: slot.time, rassemblement: slot.rassemblement, date: fmt(day) });
    }
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return out;
}

// Les tables ServiceLead et DepartmentSetting viennent d'un script Supabase :
// tant qu'il n'est pas passé, la page reste utilisable sans ce bloc.
export async function loadLeads(departmentId: string, days: string[]) {
  try {
    const rows = await prisma.serviceLead.findMany({
      where: { departmentId, day: { in: days } },
      include: { member: { select: { id: true, firstName: true, lastName: true, phone: true } } },
    });
    return { byDay: new Map(rows.map((r) => [r.day, r.member])), available: true };
  } catch {
    return { byDay: new Map<string, { id: string; firstName: string; lastName: string; phone: string | null }>(), available: false };
  }
}

export async function loadGroupUrl(departmentId: string) {
  try {
    return (await prisma.departmentSetting.findUnique({ where: { departmentId } }))?.whatsappGroupUrl ?? null;
  } catch {
    return null;
  }
}

const heure = (t: string) => t.replace(":", "h");

export function leadMessage(firstName: string, s: ServiceDay) {
  return [
    `Bonjour ${firstName} !`,
    "",
    `Vous êtes lead pour le *${s.rassemblement}* du *${s.date}* à ${heure(s.time)}.`,
    "Merci de préparer les chants et de confirmer en répondant à ce message.",
    "",
    "Que Dieu vous bénisse !",
  ].join("\n");
}

export function planningMessage(departmentName: string, rows: { s: ServiceDay; name: string | null }[]) {
  return [
    `*Planning des leads, ${departmentName}*`,
    "",
    ...rows.map(({ s, name }) => `- ${s.date.charAt(0).toUpperCase()}${s.date.slice(1)} (${heure(s.time)}) : ${name ? `*${name}*` : "à désigner"}`),
    "",
    "Répétition chaque samedi de 14h30 à 18h30. Merci à chacun !",
  ].join("\n");
}
