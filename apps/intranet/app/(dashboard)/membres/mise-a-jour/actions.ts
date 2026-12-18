"use server";

import { prisma } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAccess, requireUser } from "@/lib/auth";
import { campaignRows, censusSuspended, getCampaign, setCampaign, setCensusSuspended } from "@/lib/campaign";
import { casablancaToUtc } from "@/lib/programme";

const BACK = "/membres/mise-a-jour";

// Lance (ou prolonge) la campagne : date limite à 23h59, heure de Casablanca.
export async function saveCampaign(formData: FormData) {
  const user = await requireAccess("membres", "edit");
  const day = String(formData.get("fin") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) redirect(`${BACK}?erreur=date`);
  const end = casablancaToUtc(day, "23:59");
  if (end.getTime() < Date.now()) redirect(`${BACK}?erreur=date`);
  const { start } = await getCampaign();
  await setCampaign(start ?? new Date(), end, user.email);
  revalidatePath(BACK);
  redirect(`${BACK}?enregistre=1`);
}

// Recensement suspendu le temps de faire valider le formulaire : le parcours
// « membre » est fermé, les relances et la suppression aussi.
export async function suspendCensus() {
  const user = await requireAccess("membres", "edit");
  await setCensusSuspended(true, user.email);
  revalidatePath(BACK);
  redirect(`${BACK}?suspendu=1`);
}

// Réouverture après validation, avec une nouvelle date limite : les
// compteurs repartent de ce jour.
export async function reopenCensus(formData: FormData) {
  const user = await requireAccess("membres", "edit");
  const day = String(formData.get("fin") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) redirect(`${BACK}?erreur=date`);
  const end = casablancaToUtc(day, "23:59");
  if (end.getTime() < Date.now()) redirect(`${BACK}?erreur=date`);
  await setCampaign(new Date(), end, user.email);
  await setCensusSuspended(false, user.email);
  revalidatePath(BACK);
  redirect(`${BACK}?rouvert=1`);
}

export async function closeCampaign() {
  const user = await requireAccess("membres", "edit");
  await setCampaign(null, null, user.email);
  revalidatePath(BACK);
  redirect(`${BACK}?close=1`);
}

// Suppression des fiches restées sans réponse : uniquement sur ordre du super
// administrateur, après la date limite, avec le mot « SUPPRIMER » tapé, et
// jamais pour une personne protégée (compte, responsable, fonction pastorale).
export async function deleteNonResponders(formData: FormData) {
  const user = await requireUser();
  if (user.role !== "SUPER_ADMIN") redirect(`${BACK}?erreur=droit`);
  const { start, end } = await getCampaign();
  if (!start || !end || Date.now() < end.getTime()) redirect(`${BACK}?erreur=tot`);
  if (await censusSuspended()) redirect(`${BACK}?erreur=suspendu`);
  if (String(formData.get("confirmation") ?? "").trim().toUpperCase() !== "SUPPRIMER") redirect(`${BACK}?vue=suppression&erreur=confirmation`);
  const chosen = new Set(formData.getAll("ids").map(String));
  // Recalcul côté serveur : seules les fiches réellement sans réponse et non protégées.
  const rows = await campaignRows(start);
  const ids = rows.filter((r) => r.status === "sans-reponse" && !r.protectedReason && chosen.has(r.id)).map((r) => r.id);
  if (!ids.length) redirect(`${BACK}?vue=suppression&erreur=vide`);
  await prisma.group.updateMany({ where: { leaderMemberId: { in: ids } }, data: { leaderMemberId: null } });
  await prisma.member.updateMany({ where: { guardianId: { in: ids } }, data: { guardianId: null } });
  const { count } = await prisma.member.deleteMany({ where: { id: { in: ids } } });
  console.info(`Campagne de mise à jour : ${count} fiche(s) supprimée(s) par ${user.email}`);
  revalidatePath("/membres");
  revalidatePath(BACK);
  redirect(`${BACK}?supprime=${count}`);
}
