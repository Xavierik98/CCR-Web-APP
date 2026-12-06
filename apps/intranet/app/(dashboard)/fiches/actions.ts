"use server";

import { prisma } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAccess } from "@/lib/auth";
import { categoryFromTitle } from "@/lib/members";
import { assignFollowUp } from "@/lib/follow-up";
import { askSubgroupLeadersToIntegrate } from "@/lib/subgroups";

// Champs qu'une fiche peut écrire sur un membre.
const SUBMISSION_FIELDS = [
  "firstName",
  "lastName",
  "phone",
  "email",
  "birthDate",
  "neighborhood",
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

type Dept = { departmentId: string; role: string | null; subgroupId?: string | null };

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
      create: { memberId, departmentId: d.departmentId, role: d.role, subgroupId },
      // On n'efface pas une fonction existante avec une valeur vide.
      update: { ...(d.role ? { role: d.role } : {}), ...(subgroupId ? { subgroupId } : {}) },
    });
    // Département à sous-groupes (Jeunesse) sans groupe choisi : les
    // responsables des groupes sont chargés de l'intégrer.
    if (!ms.subgroupId && subgroups.some((s) => s.departmentId === d.departmentId)) {
      await askSubgroupLeadersToIntegrate(memberId, d.departmentId, createdById);
    }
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

  const fromTitle = categoryFromTitle((data.title as string | undefined) ?? member.title);
  if (fromTitle && member.category !== "CHILD" && !apply.has("category")) data.category = fromTitle;
  // Photo envoyée avec la fiche : elle remplace l'ancienne (badge).
  if (sub.photoUrl) data.photoUrl = sub.photoUrl;
  await prisma.member.update({ where: { id: memberId }, data });
  if (apply.has("departments")) await applyDepartments(memberId, departmentsOf(sub.departments), user.id);
  await applyResidency(memberId, sub);
  await prisma.memberSubmission.update({
    where: { id },
    data: { status: "MERGED", memberId, reviewedBy: user.email, reviewedAt: new Date() },
  });
  done();
  redirect(`/fiches?traite=fusion`);
}

export async function createFromSubmission(formData: FormData) {
  const user = await requireAccess("fiches", "edit");
  const id = String(formData.get("id"));
  const sub = await prisma.memberSubmission.findUniqueOrThrow({ where: { id } });
  const member = await prisma.member.create({
    data: {
      firstName: sub.firstName,
      lastName: sub.lastName,
      phone: sub.phone,
      email: sub.email,
      birthDate: sub.birthDate,
      neighborhood: sub.neighborhood,
      title: sub.title,
      category: sub.category ?? categoryFromTitle(sub.title),
      professionalStatus: sub.professionalStatus,
      functions: sub.functions,
      photoUrl: sub.photoUrl,
      notes:
        [
          sub.isNewcomer ? `Nouveau venu, fiche du ${sub.createdAt.toLocaleDateString("fr-FR")}${sub.howHeard ? ` (a connu l'église : ${sub.howHeard})` : ""}.` : null,
          sub.message ? `Fiche envoyée le ${sub.createdAt.toLocaleDateString("fr-FR")} : ${sub.message}` : null,
        ]
          .filter(Boolean)
          .join("\n\n") || null,
    },
  });
  await applyDepartments(member.id, departmentsOf(sub.departments), user.id);
  await applyResidency(member.id, sub);
  await prisma.memberSubmission.update({
    where: { id },
    data: { status: "CREATED", memberId: member.id, reviewedBy: user.email, reviewedAt: new Date() },
  });
  // Tout nouveau est confié automatiquement à un groupe de suivi.
  const suivi = await assignFollowUp(member.id, user.id);
  done();
  revalidatePath("/suivi");
  redirect(`/fiches?traite=cree${suivi ? `&suivi=${encodeURIComponent(suivi.leader ?? suivi.group)}` : ""}`);
}

export async function rejectSubmission(formData: FormData) {
  const user = await requireAccess("fiches", "edit");
  const id = String(formData.get("id"));
  await prisma.memberSubmission.update({
    where: { id },
    data: { status: "REJECTED", reviewedBy: user.email, reviewedAt: new Date() },
  });
  done();
  redirect(`/fiches?traite=rejet`);
}
