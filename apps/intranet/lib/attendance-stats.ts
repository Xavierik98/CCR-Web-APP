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

// Tous les rassemblements dominicaux pointés, du plus ancien au plus récent.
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

export type MonthGrowth = { month: string; sundays: number; average: number; absents: number; newcomers: number };

// Croissance sur les derniers mois : moyenne des présents par dimanche,
// habitués absents (cumul des dimanches du mois) et nouveaux venus (« Ma fiche » ou pointage).
export async function monthlyGrowth(months = 12): Promise<MonthGrowth[]> {
  const stats = await sundayStats();
  const ids = stats.map((s) => s.id);
  const [rows, fiches, venus] = await Promise.all([
    prisma.attendance.findMany({ where: { present: true, eventId: { in: ids } }, select: { memberId: true, eventId: true } }),
    prisma.memberSubmission.findMany({ where: { status: "CREATED" }, select: { reviewedAt: true, createdAt: true } }),
    // Ajoutés pendant le pointage (« Un nouveau venu ? »).
    prisma.member.findMany({ where: { notes: { startsWith: "Nouveau venu le" } }, select: { createdAt: true } }),
  ]);
  const byEvent = new Map<string, Set<string>>();
  for (const r of rows) byEvent.set(r.eventId, (byEvent.get(r.eventId) ?? new Set()).add(r.memberId));
  // Habitués absents de chaque dimanche (même règle que la relance).
  const absentsOf = new Map<string, number>();
  stats.forEach((s, i) => {
    if (i < 1) return;
    const seen = new Map<string, number>();
    for (const prev of stats.slice(Math.max(0, i - 4), i)) for (const m of byEvent.get(prev.id) ?? []) seen.set(m, (seen.get(m) ?? 0) + 1);
    const here = byEvent.get(s.id) ?? new Set();
    absentsOf.set(s.id, [...seen].filter(([m, n]) => n >= 2 && !here.has(m)).length);
  });
  const now = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" }) + "T12:00:00Z");
  const out: MonthGrowth[] = [];
  for (let k = months - 1; k >= 0; k--) {
    const d = new Date(now);
    d.setUTCDate(15);
    d.setUTCMonth(d.getUTCMonth() - k);
    const month = d.toISOString().slice(0, 7);
    const list = stats.filter((s) => s.day.startsWith(month));
    out.push({
      month,
      sundays: list.length,
      average: list.length ? Math.round(list.reduce((n, s) => n + s.total, 0) / list.length) : 0,
      absents: list.reduce((n, s) => n + (absentsOf.get(s.id) ?? 0), 0),
      newcomers:
        fiches.filter((f) => (f.reviewedAt ?? f.createdAt).toISOString().startsWith(month)).length +
        venus.filter((v) => v.createdAt.toISOString().startsWith(month)).length,
    });
  }
  return out;
}

// Protocole : nombre de pointages faits grâce au QR code de chaque badge.
export async function protocolRanking(month: string) {
  const start = new Date(`${month}-01T00:00:00Z`);
  const end = new Date(start);
  end.setUTCMonth(end.getUTCMonth() + 1);
  const rows = await prisma.attendance.groupBy({
    by: ["viaMemberId"],
    where: { viaMemberId: { not: null }, present: true, event: { startAt: { gte: start, lt: end } } },
    _count: true,
  });
  const ids = rows.map((r) => r.viaMemberId!).filter(Boolean);
  const members = await prisma.member.findMany({ where: { id: { in: ids } }, select: { id: true, firstName: true, lastName: true, photoUrl: true } });
  return rows
    .map((r) => ({ member: members.find((m) => m.id === r.viaMemberId), count: r._count }))
    .filter((r): r is { member: (typeof members)[number]; count: number } => !!r.member)
    .sort((a, b) => b.count - a.count);
}
