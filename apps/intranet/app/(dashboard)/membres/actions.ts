"use server";

import {
  prisma,
  type MemberCategory,
  type MaritalStatus,
} from "@ccr/database";
import { isNationality } from "@/lib/nationalities";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { securityEvent } from "@/lib/rate-limit";
import { requireAccess } from "@/lib/auth";
import { closePersonTasks } from "@/lib/task-links";
import { PROFESSIONAL_LABELS, STATUS_LABELS, oneOf } from "@/lib/labels";
import { assignFollowUp } from "@/lib/follow-up";
import { cleanRole, isDerivedFunction, withPosts } from "@/lib/posts";
import { checkField } from "@ccr/ui/src/validation";
import { attachChildToEcodim, categoryFromTitle, findDuplicates, findSamePerson, mergeMembers, storeFirstName, storeLastName, storePhone } from "@/lib/members";

// Cases cochées + fonctions libres séparées par des virgules.
function readFunctions(formData: FormData) {
  const checked = formData.getAll("functions").map(String);
  const free = String(formData.get("functionsOther") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return [...new Set([...checked, ...free])].filter((f) => !isDerivedFunction(f));
}

export async function mergeInto(formData: FormData) {
  const user = await requireAccess("membres", "edit");
  const keepId = String(formData.get("keepId"));
  const removeId = String(formData.get("removeId") ?? "");
  if (!removeId) redirect(`/membres/${keepId}`);
  if (keepId === removeId || (await mergeMembers(keepId, removeId, user.email)) === "comptes") redirect(`/membres/${keepId}?erreur=comptes`);
  revalidatePath("/membres");
  redirect(`/membres/${keepId}?fusionne=1`);
}

function text(formData: FormData, key: string) {
  const v = String(formData.get(key) ?? "").trim();
  return v === "" ? null : v;
}

function date(formData: FormData, key: string) {
  const v = text(formData, key);
  return v ? new Date(`${v}T00:00:00Z`) : null;
}

export async function saveMember(formData: FormData) {
  const user = await requireAccess("membres", "edit");
  const id = text(formData, "id");
  const status = oneOf(STATUS_LABELS, text(formData, "membershipStatus")) ?? "ACTIVE";
  const rawCategory = text(formData, "category");
  const category = (rawCategory && ["MAN", "WOMAN", "CHILD"].includes(rawCategory) ? rawCategory : null) as MemberCategory | null;
  const title = text(formData, "title");
  // Le titre fixe le sexe : Mme, Maman, Sœur = femme ; M., Papa, Frère = homme.
  const fromTitle = categoryFromTitle(title);
  const finalCategory = fromTitle && category !== "CHILD" ? fromTitle : category;
  const isChild = finalCategory === "CHILD";
  const rawPhone = text(formData, "phone");
  const rawEmail = text(formData, "email")?.toLowerCase() ?? null;
  const rawGuardianPhone = text(formData, "guardianPhone");
  const guardianId = isChild ? text(formData, "guardianId") : null;

  const back = `/membres/${id ?? "nouveau"}?erreur=`;
  // Mêmes règles que l'ajout express et la validation des fiches : prénom
  // obligatoire ; nom, téléphone et e-mail facultatifs mais vérifiés s'ils
  // sont remplis. Un enfant n'a ni téléphone ni e-mail : son parent, oui.
  const firstName = storeFirstName(text(formData, "firstName"));
  const lastName = storeLastName(text(formData, "lastName"));
  if (checkField("name", firstName) || (lastName && checkField("name", lastName))) redirect(`${back}nom`);
  if (!isChild && rawPhone && checkField("phone", rawPhone)) redirect(`${back}telephone`);
  if (!isChild && rawEmail && checkField("email", rawEmail)) redirect(`${back}email`);
  if (isChild && rawGuardianPhone && checkField("phone", rawGuardianPhone)) redirect(`${back}telephone`);
  if (guardianId && (guardianId === id || !(await prisma.member.findUnique({ where: { id: guardianId }, select: { id: true } })))) redirect(`${back}parent`);

  const data = {
    firstName,
    title,
    lastName,
    phone: isChild ? null : storePhone(rawPhone),
    email: isChild ? null : rawEmail,
    neighborhood: text(formData, "neighborhood"),
    address: isChild ? null : text(formData, "address")?.slice(0, 220) ?? null,
    nationality: (() => {
      const n = text(formData, "nationality");
      return isNationality(n) ? n : null;
    })(),
    maritalStatus: isChild ? null : (["SINGLE", "MARRIED"].includes(text(formData, "maritalStatus") ?? "") ? (text(formData, "maritalStatus") as MaritalStatus) : null),
    category: finalCategory,
    birthDate: date(formData, "birthDate"),
    professionalStatus: isChild ? null : oneOf(PROFESSIONAL_LABELS, text(formData, "professionalStatus")),
    membershipStatus: status,
    departedAt: status === "DEPARTED" ? date(formData, "departedAt") : null,
    departureReason: status === "DEPARTED" ? text(formData, "departureReason") : null,
    groupId: isChild ? null : text(formData, "groupId"),
    notes: text(formData, "notes"),
    functions: isChild ? [] : readFunctions(formData),
    guardianId,
    guardianName: isChild && !guardianId ? text(formData, "guardianName") : null,
    guardianPhone: isChild && !guardianId ? storePhone(rawGuardianPhone) : null,
  };

  // Nouvelle fiche : si la personne existe déjà (même téléphone ou e-mail),
  // on ouvre sa fiche au lieu de créer un doublon.
  if (!id && formData.get("forcer") !== "1") {
    const dup = (await findDuplicates({ firstName, lastName, phone: data.phone, email: data.email }, undefined, 1)).find((d) => d.score >= 10) ?? (await findSamePerson({ firstName, lastName, phone: data.phone ?? data.guardianPhone, category: finalCategory }));
    if (dup) redirect(`/membres/${dup.member.id}?doublon=1`);
  }

  // Les fonctions liées à un poste ne se cochent pas : elles suivent le rôle
  // dans le département et restent telles quelles ici.
  if (id && !isChild) {
    const cur = await prisma.member.findUnique({ where: { id }, select: { functions: true } });
    data.functions = [...data.functions, ...(cur?.functions.filter(isDerivedFunction) ?? [])];
  }

  const member = id
    ? await prisma.member.update({ where: { id }, data })
    : await prisma.member.create({ data });
  if (isChild) await attachChildToEcodim(member.id);
  // Un nouvel adulte ajouté à la main sans groupe est confié au suivi.
  else if (!id && !data.groupId && status === "ACTIVE") await assignFollowUp(member.id, user.id);
  revalidatePath("/membres");
  redirect(`/membres/${member.id}?enregistre=1`);
}

// Suppression définitive : réservée au super administrateur.
export async function deleteMember(formData: FormData) {
  const user = await requireAccess("membres", "edit");
  const id = String(formData.get("id"));
  if (user.role !== "SUPER_ADMIN") {
    await securityEvent("ACCESS_DENIED", `${user.email} → suppression d'un membre`, { userId: user.id }).catch(() => {});
    redirect("/tableau-de-bord?erreur=role");
  }
  const member = await prisma.member.findUnique({ where: { id }, select: { firstName: true, lastName: true } });
  if (!member) redirect("/membres?supprime=1");
  await prisma.group.updateMany({ where: { leaderMemberId: id }, data: { leaderMemberId: null } });
  await closePersonTasks(member!, ["suivre", "confier", "integrer"]);
  await prisma.member.deleteMany({ where: { id } });
  revalidatePath("/membres");
  redirect("/membres?supprime=1");
}

export async function addMembership(formData: FormData) {
  await requireAccess("membres", "edit");
  const memberId = String(formData.get("memberId"));
  const departmentId = String(formData.get("departmentId") ?? "");
  if (!departmentId) redirect(`/membres/${memberId}`);
  const dept = await prisma.department.findUnique({ where: { id: departmentId }, select: { name: true } });
  if (!dept) redirect(`/membres/${memberId}`);
  const role = cleanRole(dept!.name, text(formData, "role"));
  const belongs = formData.get("belongs") === "on";
  const serves = formData.get("serves") === "on";
  const ms = await withPosts([memberId], () =>
    prisma.departmentMembership.upsert({
      where: { memberId_departmentId: { memberId, departmentId } },
      create: { memberId, departmentId, role, belongs, serves },
      update: { role, belongs, serves },
    }),
  );
  // Un seul département d'appartenance par personne.
  if (belongs) await prisma.departmentMembership.updateMany({ where: { memberId, belongs: true, NOT: { id: ms.id } }, data: { belongs: false } });
  revalidatePath(`/membres/${memberId}`);
  redirect(`/membres/${memberId}?enregistre=1`);
}

export async function removeMembership(formData: FormData) {
  await requireAccess("membres", "edit");
  const id = String(formData.get("id"));
  const memberId = String(formData.get("memberId"));
  const ms = await prisma.departmentMembership.findUnique({ where: { id }, select: { memberId: true } });
  await withPosts([ms?.memberId], () => prisma.departmentMembership.deleteMany({ where: { id } }));
  revalidatePath(`/membres/${memberId}`);
  redirect(`/membres/${memberId}`);
}
