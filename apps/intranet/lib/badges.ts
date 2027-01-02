import { prisma } from "@ccr/database";
import type { CurrentUser } from "./auth";
import { canManageDepartment } from "./department-programme";
import { cleanRole } from "./posts";

// Badges par département. La couleur est celle du département sur le site
// (code couleur du logo, voir apps/public departements/theme.ts) ; le code
// CCR-XXX-000 est stable : numéro donné à la première impression.
// from / to : vignettes des listes ; tone : le badge, sur la maquette de la
// Communication (sombre, couleur du département, clair).

export type BadgeTheme = { code: string; from: string; to: string; tone: BadgeTone; protocol?: boolean; chip?: string };

const key = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// Pictogrammes des équipes (deux par badge).
const I = {
  photo: "M4 8h3l2-2.5h6L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zm8 2.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  mic: "M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21",
  note: "M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z",
  flame: "M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4 .3 1.6 1 2.3 1.8 2.6C11 9 10.8 6 12 3z",
  hands: "M12 4v13M12 4 8.5 10.500V16M12 4l3.5 6.500V16M8.5 16 5 18.500M15.5 16 19 18.500M8.5 16c0 2.5 1.5 4 3.5 4s3.5-1.5 3.5-4",
  coins: "M12 4c4 0 7 1.2 7 3s-3 3-7 3-7-1.2-7-3 3-3 7-3zM5 7v5c0 1.8 3 3 7 3s7-1.2 7-3V7M5 12v5c0 1.8 3 3 7 3s7-1.2 7-3v-5",
  chart: "M4 20h16M7 16v-4M12 16V7M17 16v-6",
  spark: "M12 3l2.2 5.800L20 11l-5.8 2.200L12 19l-2.2-5.800L4 11l5.8-2.200z",
  people: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3.5 19a5.5 5.5 0 0 1 11 0M16 11a2.5 2.5 0 1 0 0-5M17 14a5 5 0 0 1 3.5 5",
  book: "M12 7c-2-1.5-5-2-8-1.500V18c3-.5 6 0 8 1.5 2-1.5 5-2 8-1.500V5.500C17 5 14 5.5 12 7zM12 7v12.5",
  heart: "M12 20s-7.5-4.5-7.5-10A4 4 0 0 1 12 7.5 4 4 0 0 1 19.5 10c0 5.5-7.5 10-7.5 10z",
  basket: "M4 10h16l-1.5 9h-13zM8 10l3-6M16 10l-3-6",
  shield: "M12 3l7 2.500V11c0 4.5-3 8-7 10-4-2-7-5.5-7-10V5.500zM9 12l2 2 4-4",
  door: "M6 21V4h9v17M4 21h16M15 6h3v15M12 12h.01",
};

export function badgeTheme(departmentName: string): BadgeTheme {
  const k = key(departmentName);
  if (/ordre|protocole|accueil/.test(k))
    return { code: "ORD", from: "#EF8F34", to: "#6B2A08", protocol: true, tone: { deep: "#2A1006", mid: "#74300A", main: "#DE7A22", soft: "#F2B98A", pale: "#F4E1D1", light: "#F9BE8C", line: "#EF8F34", icons: [I.shield, I.door] } };
  // La maquette remise par la Communication : bleu nuit, coins dorés.
  if (/communication|media/.test(k))
    return { code: "COM", from: "#4F7FD0", to: "#0B1A3C", chip: "Communication", tone: { deep: "#0B1A3C", mid: "#132B63", main: "#2D5AA8", soft: "#A9BCDC", pale: "#D3DAE6", light: "#8FB3E8", line: "#4F7FD0", icons: [I.photo, I.mic] } };
  if (/louange|glad/.test(k))
    return { code: "LOU", from: "#E3A638", to: "#3A2806", tone: { deep: "#271A04", mid: "#62450B", main: "#C48A1F", soft: "#E8CC8C", pale: "#F3E8CE", light: "#F2D58A", line: "#E3A638", icons: [I.note, I.mic] } };
  if (/intercession/.test(k))
    return { code: "INT", from: "#5A4A33", to: "#201C16", tone: { deep: "#14110D", mid: "#2A241C", main: "#5A4D3B", soft: "#B9AD99", pale: "#E4DED2", light: "#D9C9A8", line: "#A58B5B", icons: [I.hands, I.flame] } };
  if (/jeunesse|jccr/.test(k))
    return { code: "JEU", from: "#F2C94D", to: "#EF8F34", tone: { deep: "#3B1A04", mid: "#9A4A0A", main: "#EF8F34", soft: "#F2C94D", pale: "#FAEFC8", light: "#FBD97E", line: "#F2C94D", icons: [I.spark, I.people] } };
  if (/ecodim/.test(k))
    return { code: "ECO", from: "#4FB9ED", to: "#DA2979", tone: { deep: "#14264F", mid: "#37509A", main: "#B23684", soft: "#E3A9C6", pale: "#F3E1EA", light: "#9AD6F5", line: "#4FB9ED", icons: [I.book, I.spark] } };
  if (/social/.test(k))
    return { code: "SOC", from: "#DA2979", to: "#3A0820", tone: { deep: "#2C0618", mid: "#701040", main: "#D02773", soft: "#EBA6C5", pale: "#F5E0EA", light: "#F3A6C8", line: "#DA2979", icons: [I.heart, I.basket] } };
  if (/finance|tresor/.test(k))
    return { code: "FIN", from: "#4FB9ED", to: "#06293A", tone: { deep: "#05222F", mid: "#0B4F6C", main: "#2A98CB", soft: "#A3D5EC", pale: "#DCEEF6", light: "#93D6F6", line: "#4FB9ED", icons: [I.coins, I.chart] } };
  return { code: k.replace(/[^a-z]/g, "").slice(0, 3).toUpperCase() || "CCR", from: "#E3A638", to: "#3A2806", tone: { deep: "#271A04", mid: "#62450B", main: "#C48A1F", soft: "#E8CC8C", pale: "#F3E8CE", light: "#F2D58A", line: "#E3A638", icons: [I.people, I.spark] } };
}

// Numéros définitifs d'un département, donnés un par un : deux impressions au
// même moment ne peuvent plus attribuer le même. Un numéro déjà en double est
// gardé par la première personne, l'autre en reçoit un nouveau.
export async function numberBadges(departmentId: string, membershipIds: string[]) {
  await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`badges:${departmentId}`}))`;
      const rows = await tx.departmentMembership.findMany({ where: { departmentId }, select: { id: true, badgeNumber: true }, orderBy: { id: "asc" } });
      const taken = new Set<number>();
      const todo: string[] = [];
      for (const r of rows) {
        if (r.badgeNumber && !taken.has(r.badgeNumber)) taken.add(r.badgeNumber);
        else if (r.badgeNumber || membershipIds.includes(r.id)) todo.push(r.id);
      }
      let n = Math.max(0, ...taken);
      for (const id of todo) await tx.departmentMembership.update({ where: { id }, data: { badgeNumber: ++n } });
    },
    { timeout: 20000, maxWait: 10000 },
  );
}

async function badgeNumber(ms: { id: string; departmentId: string; badgeNumber: number | null }) {
  const twins = ms.badgeNumber ? await prisma.departmentMembership.count({ where: { departmentId: ms.departmentId, badgeNumber: ms.badgeNumber } }) : 0;
  if (twins === 1) return ms.badgeNumber!;
  await numberBadges(ms.departmentId, [ms.id]);
  return (await prisma.departmentMembership.findUniqueOrThrow({ where: { id: ms.id }, select: { badgeNumber: true } })).badgeNumber!;
}

export const badgeCode = (theme: BadgeTheme, n: number) => `CCR-${theme.code}-${String(n).padStart(3, "0")}`;

export const CHURCH_MAP_URL = "https://www.google.com/maps/search/?api=1&query=44+Rue+de+Bazas+Quartier+Gironde+Casablanca";

import QRCode from "qrcode";
import type { BadgeData, BadgeTone } from "@/components/badge-card";
import { siteOrigin } from "./tasks";

const qr = (text: string) => QRCode.toString(text, { type: "svg", margin: 0, color: { dark: "#201C16", light: "#FFFFFF" } });

// Toutes les données d'un badge (numéro attribué au besoin).
export async function buildBadge(membershipId: string): Promise<(BadgeData & { memberId: string; departmentId: string }) | null> {
  const ms = await prisma.departmentMembership.findUnique({
    where: { id: membershipId },
    include: { member: { select: { id: true, firstName: true, lastName: true, photoUrl: true } }, department: { select: { id: true, name: true } } },
  });
  if (!ms) return null;
  const theme = badgeTheme(ms.department.name);
  const n = await badgeNumber(ms);
  const origin = await siteOrigin();
  const [mapQr, checkinQr] = await Promise.all([qr(CHURCH_MAP_URL), theme.protocol ? qr(`${origin}/pointage?par=${ms.member.id}`) : Promise.resolve(undefined)]);
  // Le poste écrit sur le badge est toujours celui du département.
  const role = cleanRole(ms.department.name, ms.role);
  return {
    memberId: ms.member.id,
    departmentId: ms.department.id,
    firstName: ms.member.firstName,
    lastName: ms.member.lastName,
    photoUrl: ms.member.photoUrl,
    department: ms.department.name,
    role,
    code: badgeCode(theme, n),
    from: theme.from,
    to: theme.to,
    tone: theme.tone,
    protocol: !!theme.protocol,
    chip: theme.chip,
    mapQr,
    checkinQr,
  };
}

// Qui voit un badge : le responsable de son département (ou la direction),
// et la personne elle-même. Personne d'autre.
export async function badgeAccess(user: CurrentUser, membershipId: string): Promise<"manage" | "self" | null> {
  const ms = await prisma.departmentMembership.findUnique({ where: { id: membershipId }, select: { departmentId: true, memberId: true } });
  if (!ms) return null;
  if (await canManageDepartment(user, ms.departmentId)) return "manage";
  const account = await prisma.user.findUnique({ where: { id: user.id }, select: { memberId: true } });
  return account?.memberId && account.memberId === ms.memberId ? "self" : null;
}

// Les badges de la personne connectée (un par département).
export async function myMemberships(userId: string) {
  const account = await prisma.user.findUnique({ where: { id: userId }, select: { memberId: true } });
  if (!account?.memberId) return [];
  return prisma.departmentMembership.findMany({ where: { memberId: account.memberId }, select: { id: true }, orderBy: { department: { name: "asc" } } });
}
