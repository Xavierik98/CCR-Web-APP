import { prisma, type FollowUpStatus } from "@ccr/database";
import { canEdit, canView, type CurrentUser } from "./auth";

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
