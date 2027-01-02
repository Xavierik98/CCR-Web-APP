import { prisma } from "@ccr/database";
import { redirect } from "next/navigation";
import { cache } from "react";
import { canEdit, canView, requireUser, type CurrentUser } from "./auth";
import { isProtocol, postsOf, type Level } from "./posts";
import { securityEvent } from "./rate-limit";

// Enfants de l'Écodim : leur responsable (et son adjoint) pointe leur
// présence et tient à jour leurs noms et leurs parents, sans avoir accès au
// reste des présences ni aux fiches des adultes.

export async function ecodimDepartment() {
  return prisma.department.findFirst({ where: { name: { contains: "codim", mode: "insensitive" } }, select: { id: true, name: true } });
}

// Responsable ou adjoint de l'Écodim (rôle dans le département).
export async function isChildrenKeeper(user: CurrentUser) {
  return (await postsOf(user.id)).some((p) => p.level !== "member" && /codim/i.test(p.name));
}

// view : ouvre les présences ; edit : pointe et ajoute un nouveau venu ;
// manage : rassemblement exceptionnel, suppression, rapport au pasteur ;
// reports : statistiques, absents, exports.
export type AttendanceScope = { view: boolean; edit: boolean; manage: boolean; reports: boolean; childrenOnly: boolean; protocol: Level | null };

// Qui voit et pointe quoi dans les présences. Le protocole (service d'ordre)
// y a accès d'après son poste : le responsable et l'adjoint gèrent tout, les
// autres membres de l'équipe pointent.
export const attendanceScope = cache(async (user: CurrentUser): Promise<AttendanceScope> => {
  const order: Level[] = ["lead", "deputy", "member"];
  const protocol = (await postsOf(user.id)).filter((p) => isProtocol(p.name)).map((p) => p.level).sort((a, b) => order.indexOf(a) - order.indexOf(b))[0] ?? null;
  const reads = canView(user.role, "presences");
  if (canEdit(user.role, "presences")) return { view: true, edit: true, manage: true, reports: true, childrenOnly: false, protocol };
  if (protocol) {
    const manage = protocol !== "member";
    return { view: true, edit: true, manage, reports: manage || reads, childrenOnly: false, protocol };
  }
  if (await isChildrenKeeper(user)) return { view: true, edit: true, manage: false, reports: reads, childrenOnly: true, protocol };
  return { view: reads, edit: false, manage: false, reports: reads, childrenOnly: false, protocol };
});

// En tête des pages et des actions de présences.
export async function requireAttendance(level: "view" | "edit" | "manage" | "reports") {
  const user = await requireUser();
  const scope = await attendanceScope(user);
  if (!scope[level]) {
    await securityEvent("ACCESS_DENIED", `${user.email} → présences (${level})`, { userId: user.id }).catch(() => {});
    redirect("/tableau-de-bord?erreur=role");
  }
  return user;
}

// Peut modifier la fiche d'un enfant (noms, naissance, parent).
export async function canEditChildren(user: CurrentUser) {
  return canEdit(user.role, "membres") || (await isChildrenKeeper(user));
}
