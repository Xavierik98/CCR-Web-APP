"use server";

import { prisma } from "@ccr/database";
import { checkField } from "@ccr/ui/src/validation";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { canEditChildren, ecodimDepartment } from "@/lib/children";
import { attachChildToEcodim, findSamePerson, storeFirstName, storeLastName, storePhone } from "@/lib/members";

const text = (f: FormData, k: string, max = 120) => String(f.get(k) ?? "").trim().slice(0, max) || null;

// Fiche d'un enfant tenue par l'Écodim : prénom, NOM, naissance, parent
// responsable. Mêmes règles que la fiche membre (ni téléphone ni e-mail
// propres à l'enfant).
export async function saveChild(formData: FormData) {
  const user = await requireUser();
  const ecodim = await ecodimDepartment();
  const departmentId = String(formData.get("departmentId") ?? "");
  if (!ecodim || ecodim.id !== departmentId || !(await canEditChildren(user))) redirect("/tableau-de-bord?erreur=role");
  const back = `/departements/${departmentId}/enfants`;
  const id = text(formData, "id", 40);
  const firstName = storeFirstName(text(formData, "firstName", 80));
  const lastName = storeLastName(text(formData, "lastName", 80));
  const guardianPhone = text(formData, "guardianPhone", 30);
  const birth = text(formData, "birthDate", 10);
  if (checkField("name", firstName) || (lastName && checkField("name", lastName))) redirect(`${back}?erreur=nom`);
  if (guardianPhone && checkField("phone", guardianPhone)) redirect(`${back}?erreur=telephone`);
  const guardianId = text(formData, "guardianId", 40);
  if (guardianId && !(await prisma.member.findFirst({ where: { id: guardianId, OR: [{ category: null }, { category: { not: "CHILD" } }] }, select: { id: true } }))) redirect(`${back}?erreur=parent`);
  const data = {
    firstName,
    lastName,
    birthDate: birth && /^\d{4}-\d{2}-\d{2}$/.test(birth) ? new Date(`${birth}T00:00:00Z`) : null,
    guardianId,
    guardianName: guardianId ? null : text(formData, "guardianName"),
    guardianPhone: guardianId ? null : storePhone(guardianPhone),
  };
  if (id) {
    // Seulement un enfant de l'Écodim.
    const child = await prisma.member.findFirst({ where: { id, category: "CHILD", memberships: { some: { departmentId } } }, select: { id: true } });
    if (!child) redirect(`${back}?erreur=enfant`);
    await prisma.member.update({ where: { id }, data });
  } else {
    const known = await findSamePerson({ firstName, lastName, phone: data.guardianPhone, category: "CHILD" });
    if (known) {
      await attachChildToEcodim(known.member.id);
      revalidatePath(back);
      redirect(`${back}?erreur=connu`);
    }
    const created = await prisma.member.create({ data: { ...data, category: "CHILD", membershipStatus: "ACTIVE", notes: `Ajouté(e) par l'Écodim le ${new Date().toLocaleDateString("fr-FR")}.` } });
    await attachChildToEcodim(created.id);
  }
  revalidatePath(back);
  redirect(`${back}?enregistre=1`);
}
