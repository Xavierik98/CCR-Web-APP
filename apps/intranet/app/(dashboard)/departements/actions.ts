"use server";

import { prisma, type DayOfWeek, type DepartmentEventType } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAccess, requireUser } from "@/lib/auth";
import { safePath } from "@/lib/safe-redirect";
import { closePersonTasks } from "@/lib/task-links";
import { DAYS, EVENT_TYPES, canManageDepartment } from "@/lib/department-programme";
import { canAnswerJoin, JOIN_SUBJECT } from "@/lib/join-requests";
import { findSamePerson } from "@/lib/members";
import { cleanRole, withPosts } from "@/lib/posts";
import { canManageAnnouncements } from "@/lib/announcements";

function text(formData: FormData, key: string) {
  const v = String(formData.get(key) ?? "").trim();
  return v === "" ? null : v;
}

const departmentName = async (id: string) => (await prisma.department.findUnique({ where: { id }, select: { name: true } }))?.name ?? "";

// Responsable du département ou rôle avec droit d'écriture.
async function requireManager(departmentId: string) {
  const user = await requireAccess("departements");
  if (!(await canManageDepartment(user, departmentId))) redirect(`/departements/${departmentId}`);
  return user;
}

export async function saveDepartment(formData: FormData) {
  await requireAccess("departements", "edit");
  const id = text(formData, "id");
  const name = text(formData, "name");
  if (!name) redirect(id ? `/departements/${id}` : "/departements");
  const data = { name, description: text(formData, "description") };
  const dept = id
    ? await prisma.department.update({ where: { id }, data })
    : await prisma.department.create({ data });
  revalidatePath("/departements");
  redirect(`/departements/${dept.id}?enregistre=1`);
}

export async function deleteDepartment(formData: FormData) {
  await requireAccess("departements", "edit");
  const id = String(formData.get("id"));
  const team = await prisma.departmentMembership.findMany({ where: { departmentId: id, role: { not: null } }, select: { memberId: true } });
  const chiefs = await prisma.departmentSubgroup.findMany({ where: { departmentId: id }, select: { leaderMemberId: true } });
  await withPosts([...team.map((t) => t.memberId), ...chiefs.map((c) => c.leaderMemberId)], () => prisma.department.deleteMany({ where: { id } }));
  revalidatePath("/departements");
  redirect("/departements");
}

export async function addDepartmentMember(formData: FormData) {
  const departmentId = String(formData.get("departmentId"));
  await requireManager(departmentId);
  const memberId = text(formData, "memberId");
  if (memberId) {
    const role = cleanRole(await departmentName(departmentId), text(formData, "role"));
    await withPosts([memberId], () =>
      prisma.departmentMembership.upsert({
        where: { memberId_departmentId: { memberId, departmentId } },
        create: { memberId, departmentId, role },
        update: { role },
      }),
    );
  }
  revalidatePath(`/departements/${departmentId}`);
  redirect(`/departements/${departmentId}?enregistre=1`);
}

export async function updateMembershipRole(formData: FormData) {
  const id = String(formData.get("id"));
  const current = await prisma.departmentMembership.findUniqueOrThrow({ where: { id } });
  await requireManager(current.departmentId);
  const role = cleanRole(await departmentName(current.departmentId), text(formData, "role"));
  const ms = await withPosts([current.memberId], () => prisma.departmentMembership.update({ where: { id }, data: { role } }));
  revalidatePath(`/membres/${current.memberId}`);
  revalidatePath("/badges");
  revalidatePath(`/departements/${ms.departmentId}`);
  redirect(`/departements/${ms.departmentId}?enregistre=1`);
}

export async function removeDepartmentMember(formData: FormData) {
  const id = String(formData.get("id"));
  const current = await prisma.departmentMembership.findUniqueOrThrow({ where: { id } });
  await requireManager(current.departmentId);
  const ms = await withPosts([current.memberId], () => prisma.departmentMembership.delete({ where: { id } }));
  revalidatePath(`/departements/${ms.departmentId}`);
  redirect(`/departements/${ms.departmentId}`);
}

export async function saveGroup(formData: FormData) {
  await requireAccess("departements", "edit");
  const id = text(formData, "id");
  const name = text(formData, "name");
  if (!name) redirect("/departements");
  const leaderMemberId = text(formData, "leaderMemberId");
  if (leaderMemberId) {
    // Un membre ne dirige qu'un groupe à la fois.
    await prisma.group.updateMany({
      where: { leaderMemberId, NOT: id ? { id } : undefined },
      data: { leaderMemberId: null },
    });
  }
  const data = { name, neighborhood: text(formData, "neighborhood"), leaderMemberId };
  const group = id
    ? await prisma.group.update({ where: { id }, data })
    : await prisma.group.create({ data });
  revalidatePath("/departements");
  redirect(`/departements/groupes/${group.id}?enregistre=1`);
}

export async function setGroupMember(formData: FormData) {
  await requireAccess("departements", "edit");
  const groupId = String(formData.get("groupId"));
  const memberId = text(formData, "memberId");
  const remove = formData.get("remove") === "1";
  if (memberId) {
    const m = await prisma.member.update({ where: { id: memberId }, data: { groupId: remove ? null : groupId }, select: { firstName: true, lastName: true } });
    if (!remove) await closePersonTasks(m, ["confier"]);
  }
  revalidatePath(`/departements/groupes/${groupId}`);
  redirect(`/departements/groupes/${groupId}`);
}

export async function deleteGroup(formData: FormData) {
  await requireAccess("departements", "edit");
  await prisma.group.deleteMany({ where: { id: String(formData.get("id")) } });
  revalidatePath("/departements");
  redirect("/departements");
}

// Programme récurrent du département (répétitions, prières, nettoyage…).
export async function addDepartmentEvent(formData: FormData) {
  const departmentId = String(formData.get("departmentId"));
  await requireManager(departmentId);
  const title = text(formData, "title");
  const dayOfWeek = text(formData, "dayOfWeek") as DayOfWeek | null;
  const startTime = text(formData, "startTime");
  const endTime = text(formData, "endTime");
  const type = (text(formData, "type") ?? "OTHER") as DepartmentEventType;
  const time = /^\d{2}:\d{2}$/;
  if (!title || !dayOfWeek || !DAYS.some((d) => d.key === dayOfWeek) || !startTime || !time.test(startTime) || (endTime && !time.test(endTime)) || !(type in EVENT_TYPES)) {
    redirect(`/departements/${departmentId}?erreur=programme`);
  }
  // Activité d'un sous-groupe (Eden, Bethel…) : vérifié dans ce département.
  const sg = text(formData, "subgroupId");
  const subgroupId = sg && (await prisma.departmentSubgroup.findFirst({ where: { id: sg, departmentId } })) ? sg : null;
  await prisma.departmentEvent.create({
    data: { departmentId, title: title!, description: text(formData, "description"), dayOfWeek: dayOfWeek!, startTime: startTime!, endTime, type, subgroupId },
  });
  revalidatePath(`/departements/${departmentId}`);
  redirect(`/departements/${departmentId}?enregistre=1${subgroupId ? "#groupes" : ""}`);
}

export async function deleteDepartmentEvent(formData: FormData) {
  const id = String(formData.get("id"));
  const event = await prisma.departmentEvent.findUniqueOrThrow({ where: { id } });
  await requireManager(event.departmentId);
  await prisma.departmentEvent.deleteMany({ where: { id } });
  revalidatePath(`/departements/${event.departmentId}`);
  redirect(`/departements/${event.departmentId}?enregistre=1`);
}

// Lead d'un rassemblement : choisi par le responsable parmi l'équipe du département.
export async function setServiceLead(formData: FormData) {
  const departmentId = String(formData.get("departmentId"));
  await requireManager(departmentId);
  const day = String(formData.get("day") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) redirect(`/departements/${departmentId}`);
  const memberId = text(formData, "memberId");
  if (!memberId) {
    await prisma.serviceLead.deleteMany({ where: { departmentId, day } });
  } else {
    const inTeam = await prisma.departmentMembership.findUnique({ where: { memberId_departmentId: { memberId, departmentId } } });
    if (!inTeam) redirect(`/departements/${departmentId}`);
    await prisma.serviceLead.upsert({
      where: { departmentId_day: { departmentId, day } },
      create: { departmentId, day, memberId },
      update: { memberId },
    });
  }
  revalidatePath(`/departements/${departmentId}`);
  redirect(`/departements/${departmentId}?enregistre=1#leads`);
}

export async function saveGroupUrl(formData: FormData) {
  const departmentId = String(formData.get("departmentId"));
  await requireManager(departmentId);
  const url = text(formData, "whatsappGroupUrl")?.replace(/%0A$/i, "").trim() ?? null;
  if (url && !/^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+$/.test(url)) redirect(`/departements/${departmentId}?erreur=groupe`);
  await prisma.departmentSetting.upsert({
    where: { departmentId },
    create: { departmentId, whatsappGroupUrl: url },
    update: { whatsappGroupUrl: url },
  });
  revalidatePath(`/departements/${departmentId}`);
  redirect(`/departements/${departmentId}?enregistre=1`);
}

// Range un membre dans un sous-groupe (ou le retire de son groupe).
export async function setMemberSubgroup(formData: FormData) {
  const membershipId = String(formData.get("membershipId"));
  const ms = await prisma.departmentMembership.findUniqueOrThrow({ where: { id: membershipId } });
  await requireManager(ms.departmentId);
  const sg = text(formData, "subgroupId");
  const subgroupId = sg && (await prisma.departmentSubgroup.findFirst({ where: { id: sg, departmentId: ms.departmentId } })) ? sg : null;
  const updated = await prisma.departmentMembership.update({ where: { id: membershipId }, data: { subgroupId }, select: { member: { select: { firstName: true, lastName: true } } } });
  if (subgroupId) await closePersonTasks(updated.member, ["integrer"]);
  revalidatePath(`/departements/${ms.departmentId}`);
  redirect(`/departements/${ms.departmentId}?enregistre=1#groupes`);
}

// Lien de réunion du rassemblement en ligne (Zoom), gardé pour les annonces.
export async function saveMeetingUrl(formData: FormData) {
  const departmentId = String(formData.get("departmentId"));
  await requireManager(departmentId);
  const url = text(formData, "meetingUrl")?.trim() ?? null;
  if (url && !/^https:\/\/[^\s]+$/.test(url)) redirect(`/departements/${departmentId}?erreur=lien`);
  const group = text(formData, "announceGroupUrl")?.trim() ?? null;
  if (group && !/^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]+/.test(group)) redirect(`/departements/${departmentId}?erreur=groupe`);
  const data = { meetingUrl: url, ...(formData.has("announceGroupUrl") ? { announceGroupUrl: group } : {}) };
  await prisma.departmentSetting.upsert({ where: { departmentId }, create: { departmentId, ...data }, update: data });
  revalidatePath(`/departements/${departmentId}`);
  revalidatePath("/annonces");
  redirect(`/departements/${departmentId}?enregistre=1`);
}

// Envoi immédiat du lien du rassemblement dans le canal d'annonces WhatsApp.
export async function sendMeetingNow(formData: FormData) {
  const departmentId = String(formData.get("departmentId"));
  const user = await requireAccess("departements");
  if (!(await canManageAnnouncements(user))) redirect(`/departements/${departmentId}`);
  const setting = await prisma.departmentSetting.findUnique({ where: { departmentId }, select: { meetingUrl: true } });
  if (!setting?.meetingUrl) redirect(`/departements/${departmentId}?erreur=lien`);
  const img = String(formData.get("imageUrl") ?? "").trim();
  const a = await prisma.announcement.create({
    data: {
      images: /^https:\/\//.test(img) ? [img.slice(0, 600)] : [],
      title: "Rassemblement dominical en ligne",
      body: `*CULTE DOMINICAL*\n\nShalom famille,\n\nCi-joint le lien de notre rassemblement : ${setting!.meetingUrl}\n\nBon moment à tous.\n\n_Communication CCR Casablanca_`,
      scheduledAt: new Date(),
      status: "REMINDED",
      remindedAt: new Date(),
      createdBy: user.email,
    },
  });
  redirect(`/annonces/${a.id}`);
}

// Réponse du responsable à une demande reçue du site. « equipe » : la personne
// rejoint l'équipe si sa fiche existe ; sinon une fiche préremplie part en
// validation, avec le département déjà choisi. « traite » : on la range.
export async function answerJoinRequest(formData: FormData) {
  const user = await requireUser();
  const departmentId = String(formData.get("departmentId"));
  if (!(await canAnswerJoin(user, departmentId))) redirect("/tableau-de-bord?erreur=role");
  const target = safePath(formData.get("retour"), "/tableau-de-bord").split(/[?#]/)[0];
  const back = (q: string) => redirect(`${target}?demande=${q}`);
  const department = await prisma.department.findUniqueOrThrow({ where: { id: departmentId }, select: { name: true } });
  const where = { id: String(formData.get("id")), subject: JOIN_SUBJECT, department: department.name, status: "NEW" as const };
  const m = await prisma.contactMessage.findFirst({ where });
  // Déjà traitée, par l'adjoint par exemple.
  if (!m) return back("deja");
  const { count } = await prisma.contactMessage.updateMany({ where, data: { status: "DONE", handledAt: new Date(), handledBy: user.email } });
  if (!count) return back("deja");
  let result = "traite";
  if (formData.get("choix") === "equipe") {
    try {
      const known = await findSamePerson({ firstName: m.firstName, lastName: m.lastName, phone: m.phone, category: null });
      if (known) {
        await prisma.departmentMembership.upsert({
          where: { memberId_departmentId: { memberId: known.member.id, departmentId } },
          create: { memberId: known.member.id, departmentId, serves: true },
          update: { serves: true },
        });
        result = "ajoute";
      } else {
        await prisma.memberSubmission.create({
          data: { firstName: m.firstName, lastName: m.lastName, phone: m.phone, email: m.email, departments: [{ departmentId, role: null, belongs: false, serves: true }], message: `Demande reçue du site pour ${department.name}, acceptée par le responsable.` },
        });
        result = "fiche";
      }
    } catch (e) {
      await prisma.contactMessage.updateMany({ where: { id: m.id }, data: { status: "NEW", handledAt: null, handledBy: null } });
      throw e;
    }
  }
  revalidatePath(`/departements/${departmentId}`);
  revalidatePath("/messages");
  revalidatePath("/tableau-de-bord");
  return back(result);
}
