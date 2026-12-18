import { prisma } from "@ccr/database";
import { casablancaNow, casablancaToUtc } from "./programme";

// Pointage en libre-service (QR code présenté par le protocole à l'entrée).

const dayOf = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" });
const BEFORE = 2 * 3600000; // ouvert 2 h avant le début
const AFTER = 4 * 3600000; // et jusqu'à 4 h après

// Rassemblement en cours (ou sur le point de commencer). Le dimanche, le rassemblement est
// créé automatiquement s'il n'existe pas encore.
export async function currentService(): Promise<{ id: string; title: string; startAt: Date } | null> {
  const now = new Date();
  const today = dayOf(now);
  const around = await prisma.serviceEvent.findMany({
    where: { startAt: { gte: new Date(now.getTime() - 2 * 86400000), lte: new Date(now.getTime() + 2 * 86400000) } },
    select: { id: true, title: true, startAt: true, type: true },
    orderBy: { startAt: "asc" },
  });
  const open = around.find((e) => dayOf(e.startAt) === today && now.getTime() >= e.startAt.getTime() - BEFORE && now.getTime() <= e.startAt.getTime() + AFTER);
  if (open) return open;
  const local = casablancaNow(now);
  const isSunday = local.getUTCDay() === 0;
  const minutes = local.getUTCHours() * 60 + local.getUTCMinutes();
  if (isSunday && minutes >= 8 * 60 + 30 && minutes <= 14 * 60 + 30 && !around.some((e) => e.type === "SERVICE" && dayOf(e.startAt) === today)) {
    return prisma.serviceEvent.create({
      data: { title: "Rassemblement dominical", type: "SERVICE", startAt: casablancaToUtc(today, "10:30") },
      select: { id: true, title: true, startAt: true },
    });
  }
  return null;
}

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ");

// Nom affiché sans tout dévoiler : prénom, initiale du nom, fin du téléphone.
export function maskedName(m: { firstName: string; lastName: string; phone: string | null }) {
  const digits = (m.phone ?? "").replace(/\D/g, "");
  return {
    name: `${m.firstName}${m.lastName ? ` ${m.lastName.trim()[0]?.toUpperCase()}.` : ""}`,
    hint: digits.length >= 4 ? `tél. …${digits.slice(-2)}` : null,
  };
}

export async function searchMembers(query: string) {
  const words = norm(query).split(/\s+/).filter((w) => w.length >= 2);
  if (!words.length || norm(query).replace(/\s/g, "").length < 3) return [];
  const members = await prisma.member.findMany({
    where: { membershipStatus: "ACTIVE" },
    select: { id: true, firstName: true, lastName: true, phone: true },
  });
  return members
    .map((m) => {
      const hay = norm(`${m.firstName} ${m.lastName}`).split(/\s+/);
      const score = words.reduce((s, w) => s + (hay.some((h) => h === w) ? 3 : hay.some((h) => h.startsWith(w)) ? 2 : 0), 0);
      const all = words.every((w) => hay.some((h) => h.startsWith(w)));
      return { m, score: all ? score : 0 };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map(({ m }) => ({ id: m.id, ...maskedName(m) }));
}
