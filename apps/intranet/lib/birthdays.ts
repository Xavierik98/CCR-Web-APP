import { prisma } from "@ccr/database";
import { casablancaNow } from "./programme";

// Anniversaires des membres : à partir des dates de naissance des fiches.
// Le jour même, tout l'intranet est prévenu pour fêter la personne.

export type Birthday = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  guardianPhone: string | null;
  isChild: boolean;
  day: number; // jour du mois
  month: number; // 1 à 12
  inDays: number; // 0 = aujourd'hui
  age: number; // âge atteint ce jour-là
  departments: string[];
};

const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

export const birthdayLabel = (b: Pick<Birthday, "day" | "month">) => `${b.day === 1 ? "1er" : b.day} ${MONTHS[b.month - 1]}`;

// Jour du calendrier à Casablanca (minuit UTC du jour local).
function today() {
  const n = casablancaNow();
  return Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate());
}

// Prochain anniversaire de chaque membre actif, dans les `days` jours à venir
// (365 : toute l'année), du plus proche au plus lointain.
export async function upcomingBirthdays(days = 365): Promise<Birthday[]> {
  const members = await prisma.member.findMany({
    where: { membershipStatus: "ACTIVE", birthDate: { not: null } },
    select: {
      id: true,
      firstName: true,
      lastName: true,
      phone: true,
      guardianPhone: true,
      category: true,
      birthDate: true,
      guardian: { select: { phone: true } },
      memberships: { select: { department: { select: { name: true } } } },
    },
  });
  const t = today();
  const year = new Date(t).getUTCFullYear();
  const out: Birthday[] = [];
  for (const m of members) {
    const b = m.birthDate!;
    const month = b.getUTCMonth();
    const day = b.getUTCDate();
    // Né un 29 février : fêté le 28 les années non bissextiles.
    const at = (y: number) => {
      const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
      return Date.UTC(y, month, month === 1 && day === 29 && !leap ? 28 : day);
    };
    let next = at(year);
    let y = year;
    if (next < t) next = at(++y);
    const inDays = Math.round((next - t) / 86400000);
    if (inDays > days) continue;
    out.push({
      id: m.id,
      firstName: m.firstName.trim(),
      lastName: m.lastName.trim(),
      phone: m.phone,
      guardianPhone: m.guardianPhone ?? m.guardian?.phone ?? null,
      isChild: m.category === "CHILD",
      day,
      month: month + 1,
      inDays,
      age: y - b.getUTCFullYear(),
      departments: m.memberships.map((d) => d.department.name),
    });
  }
  return out.sort((a, b) => a.inDays - b.inDays || a.firstName.localeCompare(b.firstName, "fr"));
}

// Anniversaires du jour, gardés quelques minutes en mémoire : la cloche de
// l'intranet interroge le serveur toutes les quelques secondes.
let cache: { key: string; at: number; list: Birthday[] } | null = null;
export async function todaysBirthdays() {
  const key = new Date(today()).toISOString().slice(0, 10);
  if (cache && cache.key === key && Date.now() - cache.at < 10 * 60000) return cache.list;
  const list = (await upcomingBirthdays(0)).filter((b) => b.inDays === 0);
  cache = { key, at: Date.now(), list };
  return list;
}

const nameOf = (b: Birthday) => [b.firstName, b.lastName].filter(Boolean).join(" ");

// Message de vœux envoyé à la personne (ou à son parent pour un enfant).
export function wishMessage(b: Birthday) {
  if (b.isChild) {
    return `Bonjour ! Toute la famille CCR Casablanca souhaite un très joyeux anniversaire à ${b.firstName}. Que le Seigneur le garde, le fasse grandir en sagesse et en grâce, et remplisse sa nouvelle année de joie. Bonne fête à lui et à toute la famille !`;
  }
  return `Joyeux anniversaire ${b.firstName} ! Toute la famille CCR Casablanca se réjouit avec vous aujourd'hui. Que le Seigneur vous bénisse, vous garde et fasse de cette nouvelle année une année de grâce, de paix et de joie. Bonne fête !`;
}

// Message pour le groupe de la communauté, pour fêter ensemble.
export function groupMessage(list: Birthday[]) {
  if (!list.length) return "";
  const names = list.map(nameOf);
  const who = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} et ${names[names.length - 1]}`;
  return [
    `Aujourd'hui, nous fêtons l'anniversaire de ${who} !`,
    "",
    `Toute la famille CCR Casablanca ${list.length > 1 ? "leur" : "lui"} souhaite une année bénie, pleine de la grâce et de la paix du Seigneur.`,
    "",
    "« L'Éternel te bénira et te gardera. » (Nombres 6:24)",
    "",
    "Laissez vos vœux en réponse !",
  ].join("\n");
}

export const birthdayNames = (list: Birthday[]) => list.map(nameOf);
