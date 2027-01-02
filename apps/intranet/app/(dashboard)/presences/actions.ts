"use server";

import { prisma, type MemberCategory } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { attendanceScope, requireAttendance } from "@/lib/children";
import { isAttendanceLocked, isPastDay } from "@/lib/attendance-lock";
import { ensureOnlineMethod } from "@/lib/online-presence";
import { eventReport } from "@/lib/pastor-report";
import { casablancaToUtc, isSunday } from "@/lib/programme";
import { sendWhatsApp } from "@/lib/whatsapp";
import { assignFollowUp } from "@/lib/follow-up";
import { attachChildToEcodim, findDuplicates, findSamePerson, storeFirstName, storeLastName, storePhone } from "@/lib/members";
import { checkField } from "@ccr/ui/src/validation";

// Refuse toute modification d'un pointage clôturé (jour du rassemblement passé).
async function requireOpenEvent(eventId: string, memberId?: string) {
  const user = await requireUser();
  const scope = await attendanceScope(user);
  if (!scope.edit) redirect("/tableau-de-bord?erreur=role");
  // Responsable de l'Écodim : uniquement les enfants.
  if (scope.childrenOnly) {
    if (!memberId) throw new Error("Action réservée à la gestion des présences.");
    const m = await prisma.member.findUnique({ where: { id: memberId }, select: { category: true } });
    if (m?.category !== "CHILD") throw new Error("Vous pointez uniquement les enfants.");
  }
  const event = await prisma.serviceEvent.findUnique({ where: { id: eventId }, select: { startAt: true } });
  if (!event) throw new Error("Rassemblement introuvable");
  if (isAttendanceLocked(event.startAt, user.role)) throw new Error("Pointage clôturé : seul le super administrateur peut le modifier.");
  return user;
}

// Date (AAAA-MM-JJ) d'un rassemblement à Casablanca.
function dayOf(d: Date) {
  return d.toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" });
}

// Ouvre le pointage d'un dimanche : réutilise le rassemblement de ce jour s'il existe,
// sinon le crée (Rassemblement dominical, 10h30). Les dates ne sont donc plus
// saisies à la main.
export async function openSunday(formData: FormData) {
  const user = await requireUser();
  if (!(await attendanceScope(user)).edit) redirect("/tableau-de-bord?erreur=role");
  const day = String(formData.get("day") ?? "");
  if (!isSunday(day)) redirect("/presences?erreur=dimanche");
  if (isPastDay(day, user.role)) redirect("/presences?erreur=cloture");

  const around = await prisma.serviceEvent.findMany({
    where: {
      type: "SERVICE",
      startAt: { gte: new Date(`${day}T00:00:00Z`), lt: new Date(new Date(`${day}T00:00:00Z`).getTime() + 2 * 86400000) },
    },
  });
  const existing = around.find((e) => dayOf(e.startAt) === day);
  const event =
    existing ??
    (await prisma.serviceEvent.create({
      data: { title: "Rassemblement dominical", type: "SERVICE", startAt: casablancaToUtc(day, "10:30") },
    }));
  revalidatePath("/presences");
  redirect(`/presences/${event.id}`);
}

// Rassemblement ou événement exceptionnel, en dehors du dimanche.
export async function createEvent(formData: FormData) {
  const user = await requireAttendance("manage");
  const title = String(formData.get("title") ?? "").trim() || "Rassemblement exceptionnel";
  const day = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "19:30");
  if (!day) redirect("/presences?erreur=date");
  if (isPastDay(day, user.role)) redirect("/presences?erreur=cloture");
  const event = await prisma.serviceEvent.create({
    data: { title, startAt: casablancaToUtc(day, time), type: (["SERVICE", "MEETING", "CONFERENCE"] as const).find((t) => t === formData.get("type")) ?? "OTHER" },
  });
  revalidatePath("/presences");
  redirect(`/presences/${event.id}`);
}

// Pointage case par case : chaque clic est enregistré tout de suite. Une
// personne présente l'est sur place ou en ligne.
export async function setAttendance(eventId: string, memberId: string, present: boolean, online = false) {
  await requireOpenEvent(eventId, memberId);
  if (present) {
    if (online) await ensureOnlineMethod();
    const checkInMethod = online ? "ONLINE" : "MANUAL";
    await prisma.attendance.upsert({
      where: { memberId_eventId: { memberId, eventId } },
      create: { eventId, memberId, checkInMethod },
      update: { present: true, checkInMethod },
    });
  } else {
    await prisma.attendance.deleteMany({ where: { eventId, memberId } });
  }
  revalidatePath("/presences");
  revalidatePath(`/presences/${eventId}`);
  revalidatePath("/tableau-de-bord");
  return { ok: true };
}

// Classe, depuis le pointage, une personne dont la catégorie manque. Une
// catégorie déjà renseignée ne se modifie que dans la fiche du membre.
export async function classifyMember(eventId: string, memberId: string, category: MemberCategory) {
  await requireOpenEvent(eventId);
  if (!["MAN", "WOMAN", "CHILD"].includes(category)) return { ok: false };
  await prisma.member.updateMany({ where: { id: memberId, category: null }, data: { category } });
  revalidatePath(`/presences/${eventId}`);
  return { ok: true };
}

// Valide d'un coup les sexes suggérés d'après le prénom (personnes sans catégorie).
export async function classifyMany(eventId: string, items: { id: string; category: MemberCategory }[]) {
  await requireOpenEvent(eventId);
  for (const cat of ["MAN", "WOMAN"] as const) {
    const ids = items.filter((i) => i.category === cat).map((i) => i.id);
    if (ids.length) await prisma.member.updateMany({ where: { id: { in: ids }, category: null }, data: { category: cat } });
  }
  revalidatePath(`/presences/${eventId}`);
  return { ok: true };
}

export async function deleteEvent(formData: FormData) {
  const id = String(formData.get("id"));
  await requireAttendance("manage");
  await requireOpenEvent(id);
  await prisma.serviceEvent.deleteMany({ where: { id } });
  revalidatePath("/presences");
  redirect("/presences");
}

// Personnes connectées en ligne qu'on ne peut pas nommer (s'ajoutent aux
// personnes pointées « en ligne »).
export async function setOnlineCount(formData: FormData) {
  const id = String(formData.get("eventId"));
  await requireAttendance("manage");
  await requireOpenEvent(id);
  const raw = String(formData.get("onlineCount") ?? "").trim();
  const n = raw === "" ? null : Math.max(0, Math.floor(Number(raw)));
  await prisma.serviceEvent.update({ where: { id }, data: { onlineCount: Number.isFinite(n as number) ? n : null } });
  revalidatePath(`/presences/${id}`);
  redirect(`/presences/${id}?enligne=1`);
}

// Envoi immédiat du rapport au pasteur par le service WhatsApp configuré.
export async function sendPastorReportNow(formData: FormData) {
  await requireAttendance("manage");
  const id = String(formData.get("eventId"));
  const report = await eventReport(id);
  if (!report) redirect("/presences");
  const result = await sendWhatsApp("pasteur", report.text);
  if (result.ok) await prisma.serviceEvent.update({ where: { id }, data: { attendanceReportSentAt: new Date() } });
  revalidatePath(`/presences/${id}`);
  redirect(`/presences/${id}?rapport=${result.ok ? "envoye" : "echec"}`);
}

// Rapport envoyé à la main (bouton qui ouvre WhatsApp) : on le note.
export async function markReportSent(eventId: string) {
  await requireAttendance("manage");
  await prisma.serviceEvent.update({ where: { id: eventId }, data: { attendanceReportSentAt: new Date() } });
  revalidatePath(`/presences/${eventId}`);
}

// Nouveau venu au rassemblement : fiche membre créée en quelques secondes, marqué
// présent, et confié aussitôt à un groupe de suivi. Il complétera sa fiche
// plus tard avec le lien « Ma fiche ».
export async function addNewcomer(formData: FormData) {
  const eventId = String(formData.get("eventId") ?? "");
  const scopeUser = await requireUser();
  const childrenOnly = (await attendanceScope(scopeUser)).childrenOnly;
  if (childrenOnly) formData.set("category", "CHILD");
  const user = childrenOnly ? scopeUser : await requireOpenEvent(eventId);
  if (childrenOnly) {
    const ev = await prisma.serviceEvent.findUnique({ where: { id: eventId }, select: { startAt: true } });
    if (!ev || isAttendanceLocked(ev.startAt, scopeUser.role)) throw new Error("Pointage clôturé.");
  }
  const firstName = storeFirstName(String(formData.get("firstName") ?? ""));
  const lastName = storeLastName(String(formData.get("lastName") ?? ""));
  const rawPhone = String(formData.get("phone") ?? "").trim().slice(0, 30) || null;
  const category = String(formData.get("category") ?? "") as MemberCategory;
  const back = `/presences/${eventId}`;
  if (!firstName || checkField("name", firstName) || (lastName && checkField("name", lastName))) redirect(`${back}?nouveau_erreur=nom#nouveau`);
  if (rawPhone && checkField("phone", rawPhone)) redirect(`${back}?nouveau_erreur=telephone#nouveau`);
  if (!["MAN", "WOMAN", "CHILD"].includes(category)) redirect(`${back}?nouveau_erreur=categorie#nouveau`);
  // Mêmes règles que la fiche membre : pour un enfant, le numéro est celui
  // du parent responsable.
  const isChild = category === "CHILD";
  const phone = storePhone(rawPhone);

  // Même téléphone qu'une fiche existante : c'est quelqu'un qu'on connaît déjà.
  // Même nom complet (et pas un autre numéro) : on pointe la fiche existante
  // au lieu d'en créer une seconde.
  const known =
    (phone && !isChild ? (await findDuplicates({ firstName, lastName, phone }, undefined, 1)).find((d) => d.score >= 10) : undefined) ??
    (await findSamePerson({ firstName, lastName, phone, category }));
  const event = await prisma.serviceEvent.findUniqueOrThrow({ where: { id: eventId }, select: { startAt: true } });
  const member =
    known?.member ??
    (await prisma.member.create({
      data: {
        firstName,
        lastName,
        phone: isChild ? null : phone,
        guardianPhone: isChild ? phone : null,
        category,
        membershipStatus: "ACTIVE",
        notes: `Nouveau venu le ${event.startAt.toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Casablanca" })}.`,
      },
    }));
  await prisma.attendance.upsert({
    where: { memberId_eventId: { memberId: member.id, eventId } },
    create: { memberId: member.id, eventId, present: true, checkInMethod: "MANUAL" },
    update: { present: true },
  });
  if (!known && isChild) await attachChildToEcodim(member.id);
  else if (!known) await assignFollowUp(member.id, user.id);
  revalidatePath(back);
  revalidatePath("/suivi");
  redirect(`${back}?nouveau=${member.id}${known ? "&connu=1" : ""}#nouveau`);
}
