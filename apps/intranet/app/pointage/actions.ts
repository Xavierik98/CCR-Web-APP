"use server";

import { rateLimit } from "@/lib/rate-limit";
import { prisma } from "@ccr/database";
import { currentService, maskedName, searchMembers } from "@/lib/self-checkin";

export async function findMe(query: string) {
  // Limite : la recherche de noms ne doit pas servir à aspirer la liste.
  if (!(await rateLimit("pointage-recherche", 40, 600))) return { closed: false as const, results: [] };
  if (!(await currentService())) return { closed: true as const, results: [] };
  return { closed: false as const, results: await searchMembers(String(query).slice(0, 60)) };
}

// Enregistre la présence au rassemblement en cours (jamais un autre jour).
export async function checkMeIn(memberId: string, via?: string | null) {
  if (!(await rateLimit("pointage", 15, 600))) return { ok: false as const, reason: "trop" };
  const event = await currentService();
  if (!event) return { ok: false as const, reason: "ferme" };
  const member = await prisma.member.findFirst({ where: { id: String(memberId), membershipStatus: "ACTIVE" }, select: { id: true, firstName: true, lastName: true, phone: true } });
  if (!member) return { ok: false as const, reason: "inconnu" };
  const before = await prisma.attendance.findUnique({ where: { memberId_eventId: { memberId: member.id, eventId: event.id } }, select: { present: true } });
  // Badge du protocole scanné : le pointage est attribué à son porteur.
  const host = via && via !== member.id ? await prisma.member.findFirst({ where: { id: String(via), membershipStatus: "ACTIVE" }, select: { id: true } }) : null;
  await prisma.attendance.upsert({
    where: { memberId_eventId: { memberId: member.id, eventId: event.id } },
    create: { memberId: member.id, eventId: event.id, present: true, checkInMethod: "QR_CODE", viaMemberId: host?.id ?? null },
    update: { present: true },
  });
  return { ok: true as const, already: !!before?.present, firstName: member.firstName, ...maskedName(member) };
}
