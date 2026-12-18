import { prisma } from "@ccr/database";

// Message de présence envoyé au pasteur après le rassemblement dominical.
export function pastorMessage(input: {
  date: Date;
  total: number;
  man: number;
  woman: number;
  child: number;
  online: number;
  previous?: { total: number; date: Date } | null;
}) {
  const day = input.date.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Casablanca",
  });
  const n = (v: number, one: string, many: string) => `${v} ${v > 1 ? many : one}`;
  const online = input.online;
  const lines = [
    "Bonjour Papa !",
    "",
    `Voici le rapport de présence du rassemblement du *${day}*.`,
    "",
    `Au total, *${n(input.total, "personne", "personnes")}* ${input.total > 1 ? "étaient présentes" : "était présente"} au rassemblement :`,
    `- *${input.man}* ${input.man > 1 ? "hommes" : "homme"}`,
    `- *${input.woman}* ${input.woman > 1 ? "femmes" : "femme"}`,
    `- *${input.child}* ${input.child > 1 ? "enfants" : "enfant"}`,
    online ? `- *${n(online, "personne connectée", "personnes connectées")}* en ligne` : "- *Aucune* personne connectée en ligne",
  ];
  if (input.previous) {
    const diff = input.total - input.previous.total;
    lines.push(
      "",
      diff === 0
        ? `Autant de présents que dimanche dernier (*${input.previous.total}*).`
        : `Par rapport à dimanche dernier (*${input.previous.total}*) : *${Math.abs(diff)} ${diff > 0 ? "de plus" : "de moins"}*.`,
    );
  }
  lines.push("", "Bonne fin de journée !");
  return lines.join("\n");
}

export async function eventReport(eventId: string) {
  const event = await prisma.serviceEvent.findUnique({
    where: { id: eventId },
    include: {
      attendances: { where: { present: true }, select: { checkInMethod: true, member: { select: { category: true } } } },
    },
  });
  if (!event) return null;
  // Présents sur place, par catégorie ; les personnes pointées « en ligne »
  // s'ajoutent aux connectés sans nom.
  const c = { MAN: 0, WOMAN: 0, CHILD: 0, UNKNOWN: 0 };
  let onlineNamed = 0;
  for (const a of event.attendances) {
    if (a.checkInMethod === "ONLINE") onlineNamed += 1;
    else c[a.member.category ?? "UNKNOWN"] += 1;
  }
  const onSite = event.attendances.length - onlineNamed;
  const online = onlineNamed + (event.onlineCount ?? 0);
  // Dimanche (rassemblement) précédent, pour la comparaison des présents sur place.
  const prev = await prisma.serviceEvent.findFirst({
    where: { type: "SERVICE", startAt: { lt: event.startAt } },
    orderBy: { startAt: "desc" },
    include: { attendances: { where: { present: true }, select: { checkInMethod: true } } },
  });
  // Filtré ici et non dans la requête : la valeur ONLINE peut ne pas encore
  // exister dans la base.
  const prevOnSite = prev ? prev.attendances.filter((a) => a.checkInMethod !== "ONLINE").length : null;
  const text = pastorMessage({
    date: event.startAt,
    total: onSite,
    man: c.MAN,
    woman: c.WOMAN,
    child: c.CHILD,
    online,
    previous: prev ? { total: prevOnSite!, date: prev.startAt } : null,
  });
  return { event, text, total: onSite, online, counts: c, previous: prevOnSite };
}
