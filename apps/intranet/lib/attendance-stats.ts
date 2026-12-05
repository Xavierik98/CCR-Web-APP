import { prisma } from "@ccr/database";
import { pushTask } from "./push";

// Statistiques de présence des dimanches et relance des absents.

const dayOf = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" });
const isSundayEvent = (d: Date) => new Date(`${dayOf(d)}T12:00:00Z`).getUTCDay() === 0;

export type SundayStat = {
  id: string;
  day: string;
  onSite: number;
  online: number;
  total: number;
  MAN: number;
  WOMAN: number;
  CHILD: number;
  UNKNOWN: number;
  delta: number | null; // écart du total avec le dimanche précédent
};

// Tous les cultes du dimanche pointés, du plus ancien au plus récent.
export async function sundayStats(): Promise<SundayStat[]> {
  const events = await prisma.serviceEvent.findMany({
    where: { type: "SERVICE" },
    orderBy: { startAt: "asc" },
    select: {
      id: true,
      startAt: true,
      onlineCount: true,
      attendances: { where: { present: true }, select: { checkInMethod: true, member: { select: { category: true } } } },
    },
  });
  const out: SundayStat[] = [];
  for (const e of events.filter((e) => isSundayEvent(e.startAt))) {
    const s = { MAN: 0, WOMAN: 0, CHILD: 0, UNKNOWN: 0 };
    let onlineNamed = 0;
    for (const a of e.attendances) {
      if (a.checkInMethod === "ONLINE") onlineNamed += 1;
      else s[a.member.category ?? "UNKNOWN"] += 1;
    }
    const onSite = e.attendances.length - onlineNamed;
    const online = onlineNamed + (e.onlineCount ?? 0);
    const total = onSite + online;
    const prev = out[out.length - 1];
    out.push({ id: e.id, day: dayOf(e.startAt), onSite, online, total, ...s, delta: prev ? total - prev.total : null });
  }
  return out;
}

export type Absent = {
  id: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  presentOf: number; // présences sur les 4 dimanches précédents
  leader: string | null;
  leaderUserId: string | null;
};

// Habitués absents : présents au moins 2 des 4 dimanches précédents, mais pas
// au dernier dimanche pointé.
export async function absentees(eventId: string): Promise<{ day: string; list: Absent[] } | null> {
  const stats = await sundayStats();
  const i = stats.findIndex((s) => s.id === eventId);
  if (i < 1) return null;
  const before = stats.slice(Math.max(0, i - 4), i).map((s) => s.id);
  const rows = await prisma.attendance.findMany({
    where: { present: true, eventId: { in: [eventId, ...before] } },
    select: { memberId: true, eventId: true },
  });
  const seen = new Map<string, number>();
  const presentLast = new Set<string>();
  for (const r of rows) {
    if (r.eventId === eventId) presentLast.add(r.memberId);
    else seen.set(r.memberId, (seen.get(r.memberId) ?? 0) + 1);
  }
  const ids = [...seen].filter(([id, n]) => n >= 2 && !presentLast.has(id)).map(([id]) => id);
  const members = await prisma.member.findMany({
    where: { id: { in: ids }, membershipStatus: "ACTIVE" },
    orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
    select: {
      id: true,
      firstName: true,
      lastName: true,
      phone: true,
      group: { select: { leader: { select: { firstName: true, lastName: true, user: { select: { id: true } } } } } },
    },
  });
  return {
    day: stats[i].day,
    list: members.map((m) => ({
      id: m.id,
      firstName: m.firstName,
      lastName: m.lastName,
      phone: m.phone,
      presentOf: seen.get(m.id) ?? 0,
      leader: m.group?.leader ? `${m.group.leader.firstName} ${m.group.leader.lastName}`.trim() : null,
      leaderUserId: m.group?.leader?.user?.id ?? null,
    })),
  };
}

export function lastSundayId(stats: SundayStat[]) {
  const today = dayOf(new Date());
  return [...stats].reverse().find((s) => s.day <= today)?.id ?? null;
}

const longDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

// Crée les tâches de relance : chaque responsable de suivi reçoit ses absents ;
// ceux qui n'ont pas de responsable avec un compte vont à la supervision
// (pasteur, super administrateur). Une seule fois par dimanche et par personne.
export async function assignRelances(eventId: string, createdById?: string | null) {
  const res = await absentees(eventId);
  if (!res || !res.list.length) return { assignees: 0, absents: 0 };
  const supervisors = (await prisma.user.findMany({ where: { role: { in: ["PASTOR", "SUPER_ADMIN"] } }, select: { id: true } })).map((u) => u.id);
  const byUser = new Map<string, Absent[]>();
  for (const a of res.list) {
    for (const uid of a.leaderUserId ? [a.leaderUserId] : supervisors) byUser.set(uid, [...(byUser.get(uid) ?? []), a]);
  }
  const title = (n: number) => `Relancer ${n} absent${n > 1 ? "s" : ""} du ${longDay(res.day)}`;
  let assignees = 0;
  for (const [assigneeId, list] of byUser) {
    const exists = await prisma.task.findFirst({ where: { assigneeId, title: { endsWith: `du ${longDay(res.day)}`, startsWith: "Relancer" } } });
    if (exists) continue;
    await prisma.task.create({
      data: {
        assigneeId,
        createdById: createdById ?? null,
        dueAt: new Date(Date.now() + 3 * 86400000),
        title: title(list.length),
        description: [
          "Personnes habituées absentes ce dimanche : prenez de leurs nouvelles.",
          ...list.map((a) => `- ${a.lastName ? `${a.lastName.toUpperCase()} ` : ""}${a.firstName}${a.phone ? ` : ${a.phone}` : " (pas de téléphone)"}${a.leaderUserId === assigneeId ? "" : a.leader ? ` (suivi par ${a.leader})` : ""}`),
          "Détail : /presences/statistiques",
        ].join("\n"),
      },
    });
    await pushTask([assigneeId], title(list.length));
    assignees += 1;
  }
  return { assignees, absents: res.list.length };
}
