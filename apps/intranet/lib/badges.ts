import { prisma } from "@ccr/database";
import type { CurrentUser } from "./auth";
import { canManageDepartment } from "./department-programme";

// Badges par département : couleurs du logo propres à chaque équipe, code
// CCR-XXX-000 stable (numéro donné à la première impression).

export type BadgeTheme = { code: string; from: string; to: string; accent: string; protocol?: boolean; variant?: "navy"; chip?: string };

const key = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function badgeTheme(departmentName: string): BadgeTheme {
  const k = key(departmentName);
  if (/ordre|protocole|accueil/.test(k)) return { code: "ORD", from: "#4174B6", to: "#16264A", accent: "#F2C94D", protocol: true };
  // Maquette fournie par la Communication : bleu nuit, coins dorés.
  if (/communication|media/.test(k)) return { code: "COM", from: "#4F7FD0", to: "#0B1A3C", accent: "#E3A638", variant: "navy", chip: "Communication" };
  if (/louange|glad/.test(k)) return { code: "LOU", from: "#F2C94D", to: "#E3A638", accent: "#F2C94D" };
  if (/intercession/.test(k)) return { code: "INT", from: "#5A4A33", to: "#201C16", accent: "#F2C94D" };
  if (/jeunesse|jccr/.test(k)) return { code: "JEU", from: "#F2C94D", to: "#EF8F34", accent: "#EF8F34" };
  if (/ecodim/.test(k)) return { code: "ECO", from: "#4FB9ED", to: "#DA2979", accent: "#F2C94D" };
  if (/social/.test(k)) return { code: "SOC", from: "#E06BA0", to: "#DA2979", accent: "#E06BA0" };
  if (/finance|tresor/.test(k)) return { code: "FIN", from: "#E3A638", to: "#9A6A0C", accent: "#E3A638" };
  return { code: k.replace(/[^a-z]/g, "").slice(0, 3).toUpperCase() || "CCR", from: "#E3A638", to: "#DA2979", accent: "#F2C94D" };
}

// Donne au badge son numéro définitif s'il n'en a pas encore.
export async function ensureBadgeNumber(membershipId: string) {
  const m = await prisma.departmentMembership.findUniqueOrThrow({ where: { id: membershipId }, select: { badgeNumber: true, departmentId: true } });
  if (m.badgeNumber) return m.badgeNumber;
  const max = await prisma.departmentMembership.aggregate({ where: { departmentId: m.departmentId }, _max: { badgeNumber: true } });
  const n = (max._max.badgeNumber ?? 0) + 1;
  await prisma.departmentMembership.updateMany({ where: { id: membershipId, badgeNumber: null }, data: { badgeNumber: n } });
  return (await prisma.departmentMembership.findUniqueOrThrow({ where: { id: membershipId }, select: { badgeNumber: true } })).badgeNumber!;
}

export const badgeCode = (theme: BadgeTheme, n: number) => `CCR-${theme.code}-${String(n).padStart(3, "0")}`;

export const CHURCH_MAP_URL = "https://www.google.com/maps/search/?api=1&query=44+Rue+de+Bazas+Quartier+Gironde+Casablanca";

import QRCode from "qrcode";
import type { BadgeData } from "@/components/badge-card";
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
  const n = await ensureBadgeNumber(ms.id);
  const origin = await siteOrigin();
  const [mapQr, checkinQr] = await Promise.all([qr(CHURCH_MAP_URL), theme.protocol ? qr(`${origin}/pointage?par=${ms.member.id}`) : Promise.resolve(undefined)]);
  const role = ms.role;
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
    accent: theme.accent,
    protocol: !!theme.protocol,
    variant: theme.variant,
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
