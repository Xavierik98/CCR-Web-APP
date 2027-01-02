"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canEdit, requireUser } from "@/lib/auth";
import { attendanceScope } from "@/lib/children";
import { assignRelances } from "@/lib/attendance-stats";

// Attribue les relances des absents du dimanche choisi.
export async function assignAbsentRelances(formData: FormData) {
  const user = await requireUser();
  if (!(await attendanceScope(user)).manage && !canEdit(user.role, "suivi")) redirect("/presences/statistiques?erreur=droit");
  const eventId = String(formData.get("eventId") ?? "");
  const r = await assignRelances(eventId, user.id);
  revalidatePath("/mes-taches");
  redirect(`/presences/statistiques?attribue=${r.assignees}&absents=${r.absents}`);
}
