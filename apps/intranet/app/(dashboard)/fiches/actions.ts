"use server";

import { prisma } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAccess } from "@/lib/auth";
import { addDeclaredChildren, attachChildToEcodim, categoryFromTitle, findDuplicates, findSamePerson, storeFirstName, storeLastName, storePhone } from "@/lib/members";
import { assignFollowUp } from "@/lib/follow-up";
import { withPosts } from "@/lib/posts";
import { askSubgroupLeadersToIntegrate } from "@/lib/subgroups";

// Champs qu'une fiche peut écrire sur un membre.
const SUBMISSION_FIELDS = [
  "firstName",
  "lastName",
  "phone",
  "email",
  "birthDate",
  "neighborhood",
  "address",
  "maritalStatus",
  "nationality",
  "category",
  "professionalStatus",
  "title",
] as const;

// Situation de séjour signalée dans la fiche : reportée dans le dossier de
// séjour (créé au besoin), datée comme signalement de la personne.
async function applyResidency(memberId: string, sub: { residencyStatus: import("@ccr/database").ResidencyStatus | null; residencyExpiry: Date | null; residencyMissing: string[]; residencyNote: string | null; createdAt: Date }) {
  if (!sub.residencyStatus && !sub.residencyExpiry && !sub.residencyMissing.length && !sub.residencyNote) return;
  const existing = await prisma.socialSupportRecord.findUnique({ where: { memberId } });
  const note = sub.residencyNote ? `Signalé le ${sub.createdAt.toLocaleDateString("fr-FR")} : ${sub.residencyNote}` : null;
  const data = {
    ...(sub.residencyStatus ? { residencyStatus: sub.residencyStatus } : {}),
    ...(sub.residencyExpiry ? { documentExpiry: sub.residencyExpiry } : {}),
    missingDocuments: sub.residencyMissing,
    renewalDifficulty: [existing?.renewalDifficulty, note].filter(Boolean).join("\n\n") || null,
    lastReportedAt: sub.createdAt,
    updatedBy: "fiche du membre",
  };
  if (existing) await prisma.socialSupportRecord.update({ where: { memberId }, data });
  else await prisma.socialSupportRecord.create({ data: { memberId, residencyStatus: sub.residencyStatus ?? "IN_PROGRESS", ...data } });
}

// Les anciennes fiches n'ont ni « belongs » ni « serves » : elles valaient service.
type Dept = { departmentId: string; role: string | null; subgroupId?: string | null; belongs?: boolean; serves?: boolean };

function departmentsOf(raw: unknown): Dept[] {
  return Array.isArray(raw)
    ? raw.filter((d): d is Dept => typeof d?.departmentId === "string")
    : [];
}

async function applyDepartments(memberId: string, depts: Dept[], createdById?: string) {
  const known = new Set((await prisma.department.findMany({ select: { id: true } })).map((d) => d.id));
  const subgroups = await prisma.departmentSubgroup.findMany({ select: { id: true, departmentId: true } });
  for (const d of depts.filter((d) => known.has(d.departmentId))) {
    const subgroupId = d.subgroupId && subgroups.some((s) => s.id === d.subgroupId && s.departmentId === d.departmentId) ? d.subgroupId : null;
    const ms = await prisma.departmentMembership.upsert({
      where: { memberId_departmentId: { memberId, departmentId: d.departmentId } },
      create: { memberId, departmentId: d.departmentId, role: d.role, subgroupId, belongs: !!d.belongs, serves: d.serves ?? true },
      // On n'efface pas une fonction existante avec une valeur vide, et un
      // service déjà connu reste acquis.
      update: { ...(d.role ? { role: d.role } : {}), ...(subgroupId ? { subgroupId } : {}), ...(d.belongs ? { belongs: true } : {}), ...(d.serves ?? true ? { serves: true } : {}) },
    });
    // Un seul département d'appartenance par personne.
    if (d.belongs) {
      await prisma.departmentMembership.updateMany({ where: { memberId, belongs: true, NOT: { id: ms.id } }, data: { belongs: false } });
    }
    // Département à sous-groupes (Jeunesse) sans groupe choisi : les
    // responsables des groupes sont chargés de l'intégrer.
    if (!ms.subgroupId && subgroups.some((s) => s.departmentId === d.departmentId)) {
      await askSubgroupLeadersToIntegrate(memberId, d.departmentId, createdById);
    }
  }
}

// Une fiche n'est traitée qu'une fois : un double appui, ou deux personnes en
// même temps, ne créent pas deux membres.
async function claim(id: string, status: "MERGED" | "CREATED" | "REJECTED", by: string) {
  const { count } = await prisma.memberSubmission.updateMany({ where: { id, status: "PENDING" }, data: { status, reviewedBy: by, reviewedAt: new Date() } });
  if (!count) redirect("/fiches?traite=deja");
}

// Le traitement a échoué : la fiche revient dans la liste à valider.
async function orRelease<T>(id: string, work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (e) {
    await prisma.memberSubmission.update({ where: { id }, data: { status: "PENDING", reviewedBy: null, reviewedAt: null } }).catch(() => {});
    throw e;
  }
}

function done() {
  revalidatePath("/fiches");
  revalidatePath("/membres");
}

// Écrase, sur le membre choisi, les champs cochés par la valeur envoyée.
export async function mergeSubmission(formData: FormData) {
  const user = await requireAccess("fiches", "edit");
  const id = String(formData.get("id"));
  const memberId = String(formData.get("memberId") ?? "");
  if (!memberId) redirect(`/fiches/${id}?erreur=membre`);

  const sub = await prisma.memberSubmission.findUniqueOrThrow({ where: { id } });
  const member = await prisma.member.findUniqueOrThrow({ where: { id: memberId } });
  const apply = new Set(formData.getAll("apply").map(String));

  const data: Record<string, unknown> = {};
  for (const f of SUBMISSION_FIELDS) {
    if (apply.has(f) && sub[f] !== null && sub[f] !== "") data[f] = sub[f];
  }
  if (apply.has("functions")) data.functions = [...new Set([...member.functions, ...sub.functions])];
  if (sub.message && apply.has("message")) {
    data.notes = [member.notes, `Fiche envoyée le ${sub.createdAt.toLocaleDateString("fr-FR")} : ${sub.message}`]
      .filter(Boolean)
      .join("\n\n");
  }

  // Enfant : les coordonnées de la fiche sont celles du parent.
  if ((sub.category ?? member.category) === "CHILD") {
    if (data.phone) { data.guardianPhone = storePhone(data.phone as string); data.phone = null; }
    if (data.email) data.email = null;
    if (sub.guardianName) data.guardianName = sub.guardianName;
    data.professionalStatus = null;
  } else if (data.phone) data.phone = storePhone(data.phone as string);
  const fromTitle = categoryFromTitle((data.title as string | undefined) ?? member.title);
  if (fromTitle && member.category !== "CHILD" && !apply.has("category")) data.category = fromTitle;
  // Photo envoyée avec la fiche : elle remplace l'ancienne (badge).
  if (sub.photoUrl) data.photoUrl = sub.photoUrl;
  await claim(id, "MERGED", user.email);
  await orRelease(id, async () => {
    await prisma.member.update({ where: { id: memberId }, data });
    if (apply.has("departments")) await withPosts([memberId], () => applyDepartments(memberId, departmentsOf(sub.departments), user.id));
    await applyResidency(memberId, sub);
    await addDeclaredChildren({ id: memberId, lastName: (data.lastName as string | undefined) ?? member.lastName }, sub.children);
    await prisma.memberSubmission.update({ where: { id }, data: { memberId } });
  });
  done();
  redirect(`/fiches?traite=fusion`);
}

export async function createFromSubmission(formData: FormData) {
  const user = await requireAccess("fiches", "edit");
  const id = String(formData.get("id"));
  const sub = await prisma.memberSubmission.findUniqueOrThrow({ where: { id } });
  // Fiche d'un enfant remplie par un parent : téléphone et e-mail sont ceux
  // du parent responsable (mêmes règles que la fiche membre de l'intranet).
  const isChild = sub.category === "CHILD";
  // La personne semble déjà connue : on montre sa fiche avant d'en créer une
  // seconde (« forcer » : ce sont bien deux personnes).
  if (formData.get("forcer") !== "1") {
    const category = sub.category ?? categoryFromTitle(sub.title);
    const contact = (await findDuplicates(sub, undefined, 1)).find((d) => d.score >= 13);
    const known = contact ?? (await findSamePerson({ firstName: sub.firstName, lastName: sub.lastName, phone: sub.phone, category }));
    if (known) redirect(`/fiches/${id}?membre=${known.member.id}&erreur=doublon`);
  }
  await claim(id, "CREATED", user.email);
  const suivi = await orRelease(id, async () => {
    const member = await prisma.member.create({
      data: {
        firstName: storeFirstName(sub.firstName),
        lastName: storeLastName(sub.lastName),
        phone: isChild ? null : storePhone(sub.phone),
        email: isChild ? null : sub.email,
        guardianName: isChild ? sub.guardianName : null,
        guardianPhone: isChild ? storePhone(sub.phone) : null,
        birthDate: sub.birthDate,
        neighborhood: sub.neighborhood,
        address: sub.address,
        maritalStatus: sub.maritalStatus,
        nationality: sub.nationality,
        title: sub.title,
        category: sub.category ?? categoryFromTitle(sub.title),
        professionalStatus: isChild ? null : sub.professionalStatus,
        functions: isChild ? [] : sub.functions,
        photoUrl: sub.photoUrl,
        notes:
          [
            sub.isNewcomer ? `Nouveau venu, fiche du ${sub.createdAt.toLocaleDateString("fr-FR")}${sub.howHeard ? ` (a connu la communauté : ${sub.howHeard})` : ""}.` : null,
            sub.message ? `Fiche envoyée le ${sub.createdAt.toLocaleDateString("fr-FR")} : ${sub.message}` : null,
          ]
            .filter(Boolean)
            .join("\n\n") || null,
      },
    });
    await withPosts([member.id], () => applyDepartments(member.id, departmentsOf(sub.departments), user.id));
    await applyResidency(member.id, sub);
    if (!isChild) await addDeclaredChildren(member, sub.children);
    await prisma.memberSubmission.update({ where: { id }, data: { memberId: member.id } });
    // Tout nouvel adulte est confié à un groupe de suivi ; un enfant rejoint l'Écodim.
    if (isChild) await attachChildToEcodim(member.id);
    return isChild ? null : assignFollowUp(member.id, user.id);
  });
  done();
  revalidatePath("/suivi");
  redirect(`/fiches?traite=cree${suivi ? `&suivi=${encodeURIComponent(suivi.leader ?? suivi.group)}` : ""}`);
}

export async function rejectSubmission(formData: FormData) {
  const user = await requireAccess("fiches", "edit");
  const id = String(formData.get("id"));
  await claim(id, "REJECTED", user.email);
  done();
  redirect(`/fiches?traite=rejet`);
}
