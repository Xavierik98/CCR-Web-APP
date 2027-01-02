"use server";

import { safePath } from "@/lib/safe-redirect";
import { prisma, type Role } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { PASSWORD_LINK_COOKIE, passwordProblem } from "@/lib/login-step";
import { checkField } from "@ccr/ui/src/validation";
import { requireAccess, ROLE_LABELS } from "@/lib/auth";
import { forgetHabits } from "@/lib/habits";
import { revokeSessions } from "@/lib/login-verify";
import { storePhone } from "@/lib/members";
import { keepFormerAttendanceRole, protocolTeam } from "@/lib/posts";
import { authAdmin, findAuthAccount, passwordLink, renameAuthAccount } from "@/lib/auth-accounts";

async function origin() {
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
}

// Prépare le lien « choisir mon mot de passe » et l'affiche une fois au
// super administrateur (à transmettre par WhatsApp). Renvoie false si le
// service de connexion ne répond pas.
async function showPasswordLink(email: string) {
  const link = await passwordLink(email, await origin());
  if (!link) return false;
  (await cookies()).set(PASSWORD_LINK_COOKIE, JSON.stringify({ email, link }), { httpOnly: true, secure: true, sameSite: "strict", path: "/utilisateurs", maxAge: 300 });
  return true;
}

function back(formData: FormData, fallback: string) {
  return safePath(formData.get("retour"), fallback);
}

// Attribue (ou change) le rôle d'une adresse. Réservé au super administrateur.
export async function saveUser(formData: FormData) {
  const me = await requireAccess("utilisateurs", "edit");
  await keepFormerAttendanceRole();
  const retour = back(formData, "/utilisateurs");
  const memberId = String(formData.get("memberId") ?? "") || null;
  let email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email && memberId) {
    const m = await prisma.member.findUnique({ where: { id: memberId }, select: { email: true } });
    email = m?.email?.trim().toLowerCase() ?? "";
  }
  const role = String(formData.get("role") ?? "READ_ONLY") as Role;
  const sep = retour.includes("?") ? "&" : "?";
  if (!email.includes("@") || !Object.hasOwn(ROLE_LABELS, role)) redirect(`${retour}${sep}erreur=email`);
  if (email === me.email && role !== "SUPER_ADMIN") redirect(`${retour}${sep}erreur=soi`);

  // Un même membre ne peut être lié qu'à un seul compte.
  if (memberId) await prisma.user.updateMany({ where: { memberId, NOT: { email } }, data: { memberId: null } });
  const existed = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  await prisma.user.upsert({
    where: { email },
    create: { email, role, memberId },
    update: { role, ...(memberId ? { memberId } : {}) },
  });
  revalidatePath("/utilisateurs");
  // Nouvel accès : le compte de connexion est créé et le lien pour choisir
  // le mot de passe est prêt tout de suite.
  if (!existed && (await showPasswordLink(email))) redirect(`/utilisateurs?lien=1&ouvert=1`);
  redirect(`${retour}${sep}enregistre=1`);
}

// Révoque tout accès à l'intranet pour cette adresse.
export async function deleteUser(formData: FormData) {
  const me = await requireAccess("utilisateurs", "edit");
  const retour = back(formData, "/utilisateurs");
  const email = String(formData.get("email"));
  const sep = retour.includes("?") ? "&" : "?";
  if (email === me.email) redirect(`${retour}${sep}erreur=soi`);
  const gone = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (gone) await forgetHabits(gone.id);
  await prisma.user.deleteMany({ where: { email } });
  revalidatePath("/utilisateurs");
  redirect(`${retour}${sep}revoque=1`);
}

// Responsable : son e-mail est enregistré sur sa fiche membre et un compte
// lui est ouvert avec le rôle choisi (lien de connexion envoyé à cette adresse).
export async function saveLeaderAccess(formData: FormData) {
  const me = await requireAccess("utilisateurs", "edit");
  await keepFormerAttendanceRole();
  const memberId = String(formData.get("memberId") ?? "");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "DEPARTMENT_LEADER") as Role;
  const phone = String(formData.get("phone") ?? "").trim();
  if (!memberId || !email || checkField("email", email) || !Object.hasOwn(ROLE_LABELS, role)) redirect("/utilisateurs?erreur=email#responsables");
  // Téléphone exigé pour chaque responsable (relances, rapports WhatsApp).
  if (!phone || checkField("phone", phone)) redirect("/utilisateurs?erreur=telephone#responsables");
  const taken = await prisma.user.findUnique({ where: { email } });
  if (taken && taken.memberId && taken.memberId !== memberId) redirect("/utilisateurs?erreur=pris#responsables");
  if (email === me.email && role !== "SUPER_ADMIN") redirect("/utilisateurs?erreur=soi#responsables");
  await prisma.member.update({ where: { id: memberId }, data: { email, phone: storePhone(phone) } });
  // Un membre n'a qu'un compte. Adresse corrigée (faute de frappe) : le compte
  // existant change d'adresse, avec son rôle, au lieu d'en créer un second.
  const previous = await prisma.user.findFirst({ where: { memberId } });
  if (previous && previous.email !== email && !taken) {
    await prisma.user.update({ where: { id: previous.id }, data: { email, role } });
    await renameAuthAccount(previous.email, email);
  } else {
    await prisma.user.updateMany({ where: { memberId, NOT: { email } }, data: { memberId: null } });
    await prisma.user.upsert({ where: { email }, create: { email, role, memberId }, update: { role, memberId } });
  }
  revalidatePath("/utilisateurs");
  // Tant que la personne ne s'est jamais connectée, le lien pour choisir son
  // mot de passe est préparé aussitôt.
  const account = await findAuthAccount(email);
  if (!account?.lastSignIn && (await showPasswordLink(email))) redirect("/utilisateurs?lien=1&ouvert=1");
  redirect("/utilisateurs?enregistre=1#responsables");
}

// --- Protocole : un accès pour chaque membre de l'équipe -------------------

// Ouvre ou relie le compte d'un membre du protocole. Ses droits viennent de
// son poste ; un compte déjà ouvert garde son rôle.
async function openProtocolAccount(memberId: string, email: string): Promise<"ouvert" | "relie" | "deja" | "pris"> {
  await keepFormerAttendanceRole();
  const mine = await prisma.user.findFirst({ where: { memberId }, select: { email: true } });
  if (mine) return "deja";
  const taken = await prisma.user.findUnique({ where: { email }, select: { id: true, memberId: true } });
  if (taken?.memberId) return "pris";
  if (taken) {
    await prisma.user.update({ where: { id: taken.id }, data: { memberId } });
    return "relie";
  }
  const lead = (await protocolTeam()).find((t) => t.member.id === memberId)?.level === "lead";
  await prisma.user.create({ data: { email, memberId, role: lead ? "DEPARTMENT_LEADER" : "ATTENDANCE_MANAGER" } });
  return "ouvert";
}

// Une personne : son e-mail est enregistré sur sa fiche, son accès ouvert, et
// le lien pour choisir son mot de passe est prêt à lui envoyer.
export async function openProtocolAccess(formData: FormData) {
  await requireAccess("utilisateurs", "edit");
  const memberId = String(formData.get("memberId") ?? "");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!(await protocolTeam()).some((t) => t.member.id === memberId)) redirect("/utilisateurs#protocole");
  if (!email || checkField("email", email)) redirect("/utilisateurs?erreur=email#protocole");
  const result = await openProtocolAccount(memberId, email);
  if (result === "pris") redirect("/utilisateurs?erreur=pris#protocole");
  if (result !== "deja") await prisma.member.update({ where: { id: memberId }, data: { email } });
  revalidatePath("/utilisateurs");
  if (result === "ouvert" && (await showPasswordLink(email))) redirect("/utilisateurs?lien=1&ouvert=1");
  redirect("/utilisateurs?enregistre=1#protocole");
}

// Toute l'équipe d'un coup : ceux dont la fiche porte déjà un e-mail.
export async function openProtocolAccessAll() {
  await requireAccess("utilisateurs", "edit");
  let opened = 0;
  for (const t of await protocolTeam()) {
    const email = t.member.email?.trim().toLowerCase();
    if (t.member.user || !email || checkField("email", email)) continue;
    const result = await openProtocolAccount(t.member.id, email);
    if (result === "ouvert" || result === "relie") opened++;
  }
  revalidatePath("/utilisateurs");
  redirect(`/utilisateurs?protocole=${opened}#protocole`);
}

// Le super administrateur définit un mot de passe provisoire (compte créé au
// besoin). Les sessions en cours de la personne sont fermées.
export async function setTemporaryPassword(formData: FormData) {
  await requireAccess("utilisateurs", "edit");
  const email = String(formData.get("email") ?? "").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const problem = passwordProblem(password, email);
  if (problem) redirect(`/utilisateurs?erreur=mdp&detail=${encodeURIComponent(problem)}`);
  const admin = authAdmin();
  if (!admin || !email) redirect("/utilisateurs?erreur=service");
  const existing = await findAuthAccount(email);
  const res = existing
    ? await admin!.auth.admin.updateUserById(existing.id, { password })
    : await admin!.auth.admin.createUser({ email, password, email_confirm: true });
  if (res.error) redirect(`/utilisateurs?erreur=mdp&detail=${encodeURIComponent(res.error.message)}`);
  // Accès repris en main : sessions ouvertes et clés Face ID sont retirées.
  await revokeSessions(email);
  redirect("/utilisateurs?mdp=1");
}

// Prépare un lien pour que la personne choisisse elle-même son mot de passe.
// Le lien n'est pas envoyé par e-mail (limité par Supabase) : il est montré
// une seule fois au super administrateur, qui le transmet (WhatsApp…).
export async function sendPasswordLink(formData: FormData) {
  await requireAccess("utilisateurs", "edit");
  const email = String(formData.get("email") ?? "").toLowerCase();
  if (!email || !(await showPasswordLink(email))) redirect("/utilisateurs?erreur=service");
  redirect("/utilisateurs?lien=1");
}
