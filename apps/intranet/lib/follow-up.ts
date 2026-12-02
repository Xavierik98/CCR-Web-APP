import { prisma, type FollowUpStatus } from "@ccr/database";
import { canEdit, canView, type CurrentUser } from "./auth";
import { pushTask } from "./push";

export const FOLLOW_UP: Record<FollowUpStatus, { label: string; chip: string; bar: string }> = {
  TO_CONTACT: { label: "À contacter", chip: "bg-ccr-ink/10 text-ccr-ink/70", bar: "bg-ccr-ink/30" },
  CONTACTED: { label: "Contacté", chip: "bg-ccr-blue/15 text-ccr-blue", bar: "bg-ccr-blue/60" },
  MET: { label: "Rencontré", chip: "bg-ccr-blue/25 text-ccr-blue", bar: "bg-ccr-blue" },
  REGULAR: { label: "Suivi régulier", chip: "bg-ccr-gold/25 text-[#8a5e0b]", bar: "bg-ccr-gold" },
  INTEGRATED: { label: "Intégré", chip: "bg-emerald-100 text-emerald-800", bar: "bg-emerald-500" },
  TO_FOLLOW_UP: { label: "À relancer", chip: "bg-ccr-magenta/15 text-ccr-magenta", bar: "bg-ccr-magenta" },
};
export const FOLLOW_UP_ORDER = Object.keys(FOLLOW_UP) as FollowUpStatus[];

// Groupe de suivi dirigé par la personne connectée (via sa fiche membre).
export async function ledGroupId(user: CurrentUser) {
  const account = await prisma.user.findUnique({ where: { id: user.id }, select: { member: { select: { ledGroup: { select: { id: true } } } } } });
  return account?.member?.ledGroup?.id ?? null;
}

// Supervision (pasteur, super administrateur) : répartit et modifie tout.
export const supervisesFollowUp = (user: CurrentUser) => canEdit(user.role, "suivi");

// Voit le suivi : supervision, administration, et tout responsable de groupe.
export async function seesFollowUp(user: CurrentUser) {
  return canView(user.role, "suivi") || !!(await ledGroupId(user));
}

const norm = (s: string | null | undefined) =>
  (s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

// Attribution automatique d'un nouveau à un groupe de suivi : d'abord un
// groupe de son quartier, sinon le groupe qui suit le moins de personnes.
// Seuls les groupes qui ont un responsable reçoivent des nouveaux. Le
// responsable reçoit une tâche ; sans groupe disponible, la supervision est
// prévenue. Les enfants ne sont pas concernés (suivis avec leurs parents).
export async function assignFollowUp(memberId: string, createdById?: string | null) {
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    select: { id: true, firstName: true, lastName: true, phone: true, neighborhood: true, category: true, groupId: true, ledGroup: { select: { id: true } } },
  });
  if (!member || member.groupId || member.ledGroup || member.category === "CHILD") return null;

  const groups = await prisma.group.findMany({
    where: { leaderMemberId: { not: null } },
    select: {
      id: true,
      name: true,
      neighborhood: true,
      leader: { select: { firstName: true, lastName: true, user: { select: { id: true } } } },
      _count: { select: { members: { where: { membershipStatus: "ACTIVE" } } } },
    },
  });
  const name = `${member.firstName} ${member.lastName}`.trim();

  if (!groups.length) {
    const supervisors = await prisma.user.findMany({ where: { role: { in: ["PASTOR", "SUPER_ADMIN"] } }, select: { id: true } });
    if (supervisors.length) {
      await prisma.task.createMany({
        data: supervisors.map((s) => ({
          assigneeId: s.id,
          createdById: createdById ?? null,
          dueAt: new Date(Date.now() + 2 * 86400000),
          title: `Nouveau à confier pour le suivi : ${name}`,
          description: "Aucun groupe de suivi n'a de responsable : désignez-en un pour que les nouveaux soient attribués.\nDétail : /suivi",
        })),
      });
      await pushTask(supervisors.map((s) => s.id), `Nouveau à confier pour le suivi : ${name}`);
    }
    await prisma.member.update({ where: { id: member.id }, data: { followUpStatus: "TO_CONTACT", followUpAt: new Date(), followUpBy: "attribution automatique" } });
    return null;
  }

  const quartier = norm(member.neighborhood);
  const sameArea = quartier ? groups.filter((g) => g.neighborhood && norm(g.neighborhood) === quartier) : [];
  const pool = sameArea.length ? sameArea : groups;
  const group = pool.sort((a, b) => a._count.members - b._count.members || a.name.localeCompare(b.name))[0];

  await prisma.member.update({
    where: { id: member.id },
    data: { groupId: group.id, followUpStatus: "TO_CONTACT", followUpAt: new Date(), followUpBy: "attribution automatique" },
  });
  const leaderName = group.leader ? `${group.leader.firstName} ${group.leader.lastName}` : group.name;
  const leaderUser = group.leader?.user?.id;
  // Sans compte intranet, le responsable est prévenu par la supervision.
  const assignees = leaderUser
    ? [leaderUser]
    : (await prisma.user.findMany({ where: { role: { in: ["PASTOR", "SUPER_ADMIN"] } }, select: { id: true } })).map((u) => u.id);
  await prisma.task.createMany({
    data: assignees.map((assigneeId) => ({
      assigneeId,
      createdById: createdById ?? null,
      dueAt: new Date(Date.now() + 3 * 86400000),
      title: leaderUser ? `Nouveau à suivre : ${name}` : `Prévenir ${leaderName} : nouveau à suivre, ${name}`,
      description: [
        leaderUser
          ? `Confié à votre groupe « ${group.name} » automatiquement.`
          : `Confié automatiquement au groupe « ${group.name} ». ${leaderName} n'a pas de compte intranet : transmettez-lui le contact.`,
        member.phone ? `Téléphone : ${member.phone}` : null,
        "Prenez contact puis mettez à jour son niveau de suivi.",
        `Détail : /suivi`,
      ].filter(Boolean).join("\n"),
    })),
  });
  await pushTask(assignees, leaderUser ? `Nouveau à suivre : ${name}` : `Prévenir ${leaderName} : nouveau à suivre, ${name}`);
  return { group: group.name, leader: group.leader ? leaderName : null };
}

// Nouveaux arrivés récents encore sans groupe de suivi.
// (Les membres importés du fichier Excel ne sont pas des nouveaux : seuls
// ceux créés à partir d'une fiche « Ma fiche » comptent.)
export const NOT_CHILD = { OR: [{ category: null }, { category: { not: "CHILD" as const } }] };
export function newcomersWithoutGroup() {
  return prisma.member.findMany({
    where: {
      membershipStatus: "ACTIVE",
      groupId: null,
      ledGroup: { is: null },
      submissions: { some: { status: "CREATED" } },
      ...NOT_CHILD,
    },
    select: { id: true },
  });
}
