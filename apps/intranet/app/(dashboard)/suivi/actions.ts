"use server";

import { prisma, type FollowUpStatus } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { closePersonTasks } from "@/lib/task-links";
import { FOLLOW_UP, assignFollowUp, ledGroupId, newcomersWithoutGroup, supervisesFollowUp } from "@/lib/follow-up";

// Niveau d'avancement d'une personne suivie : par le responsable de son
// groupe, ou par la supervision (pasteur, super administrateur).
export async function setFollowUp(formData: FormData) {
  const user = await requireUser();
  const memberId = String(formData.get("memberId") ?? "");
  const status = String(formData.get("status") ?? "") as FollowUpStatus;
  const note = String(formData.get("note") ?? "").trim().slice(0, 500) || null;
  if (!Object.hasOwn(FOLLOW_UP, status)) redirect("/suivi?erreur=niveau");
  const member = await prisma.member.findUnique({ where: { id: memberId }, select: { groupId: true, firstName: true, lastName: true } });
  if (!member?.groupId) redirect("/suivi");
  const mine = await ledGroupId(user);
  if (!supervisesFollowUp(user) && mine !== member!.groupId) redirect("/suivi?erreur=droit");
  await prisma.member.update({
    where: { id: memberId },
    data: { followUpStatus: status, followUpNote: note, followUpAt: new Date(), followUpBy: user.email },
  });
  // Pris en charge : la tâche « Nouveau à suivre » se coche toute seule.
  if (status !== "TO_CONTACT") await closePersonTasks(member!, ["suivre", "confier"]);
  revalidatePath("/mes-taches");
  revalidatePath("/suivi");
  revalidatePath("/tableau-de-bord");
  redirect(`/suivi?enregistre=1#groupe-${member!.groupId}`);
}

// Rattrapage : attribue tous les nouveaux (fiches validées) encore sans groupe.
export async function assignNewcomers() {
  const user = await requireUser();
  if (!supervisesFollowUp(user)) redirect("/suivi?erreur=droit");
  let n = 0;
  for (const m of await newcomersWithoutGroup()) if (await assignFollowUp(m.id, user.id)) n++;
  revalidatePath("/suivi");
  revalidatePath("/tableau-de-bord");
  redirect(`/suivi?attribues=${n}`);
}
