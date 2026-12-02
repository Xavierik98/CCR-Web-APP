"use server";

import { prisma, type Role } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { cookies, headers } from "next/headers";
import { PASSWORD_LINK_COOKIE, passwordProblem } from "@/lib/login-step";
import { checkField } from "@ccr/ui/src/validation";
import { requireAccess, ROLE_LABELS } from "@/lib/auth";

function back(formData: FormData, fallback: string) {
  const to = String(formData.get("retour") ?? "");
  return to.startsWith("/") ? to : fallback;
}

// Attribue (ou change) le rôle d'une adresse. Réservé au super administrateur.
export async function saveUser(formData: FormData) {
  const me = await requireAccess("utilisateurs", "edit");
  const retour = back(formData, "/utilisateurs");
  const memberId = String(formData.get("memberId") ?? "") || null;
  let email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email && memberId) {
    const m = await prisma.member.findUnique({ where: { id: memberId }, select: { email: true } });
    email = m?.email?.trim().toLowerCase() ?? "";
  }
  const role = String(formData.get("role") ?? "READ_ONLY") as Role;
  const sep = retour.includes("?") ? "&" : "?";
  if (!email.includes("@") || !(role in ROLE_LABELS)) redirect(`${retour}${sep}erreur=email`);
  if (email === me.email && role !== "SUPER_ADMIN") redirect(`${retour}${sep}erreur=soi`);

  // Un même membre ne peut être lié qu'à un seul compte.
  if (memberId) await prisma.user.updateMany({ where: { memberId, NOT: { email } }, data: { memberId: null } });
  await prisma.user.upsert({
    where: { email },
    create: { email, role, memberId },
    update: { role, ...(memberId ? { memberId } : {}) },
  });
  revalidatePath("/utilisateurs");
  redirect(`${retour}${sep}enregistre=1`);
}

// Révoque tout accès à l'intranet pour cette adresse.
export async function deleteUser(formData: FormData) {
  const me = await requireAccess("utilisateurs", "edit");
  const retour = back(formData, "/utilisateurs");
  const email = String(formData.get("email"));
  const sep = retour.includes("?") ? "&" : "?";
  if (email === me.email) redirect(`${retour}${sep}erreur=soi`);
  await prisma.user.deleteMany({ where: { email } });
  revalidatePath("/utilisateurs");
  redirect(`${retour}${sep}revoque=1`);
}

// Responsable : son e-mail est enregistré sur sa fiche membre et un compte
// lui est ouvert avec le rôle choisi (lien de connexion envoyé à cette adresse).
export async function saveLeaderAccess(formData: FormData) {
  const me = await requireAccess("utilisateurs", "edit");
  const memberId = String(formData.get("memberId") ?? "");
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const role = String(formData.get("role") ?? "DEPARTMENT_LEADER") as Role;
  const phone = String(formData.get("phone") ?? "").trim();
  if (!memberId || !email || checkField("email", email) || !(role in ROLE_LABELS)) redirect("/utilisateurs?erreur=email#responsables");
  // Téléphone exigé pour chaque responsable (relances, rapports WhatsApp).
  if (!phone || checkField("phone", phone)) redirect("/utilisateurs?erreur=telephone#responsables");
  const taken = await prisma.user.findUnique({ where: { email } });
  if (taken && taken.memberId && taken.memberId !== memberId) redirect("/utilisateurs?erreur=pris#responsables");
  if (email === me.email && role !== "SUPER_ADMIN") redirect("/utilisateurs?erreur=soi#responsables");
  await prisma.member.update({ where: { id: memberId }, data: { email, phone } });
  // Un membre n'a qu'un compte : l'ancienne adresse liée est remplacée.
  await prisma.user.updateMany({ where: { memberId, NOT: { email } }, data: { memberId: null } });
  await prisma.user.upsert({ where: { email }, create: { email, role, memberId }, update: { role, memberId } });
  revalidatePath("/utilisateurs");
  redirect("/utilisateurs?enregistre=1#responsables");
}

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
}

async function findAuthUser(admin: NonNullable<ReturnType<typeof adminClient>>, email: string) {
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error || !data.users.length) return null;
    const u = data.users.find((x) => x.email?.toLowerCase() === email);
    if (u) return u;
  }
  return null;
}

// Le super administrateur définit un mot de passe provisoire (compte créé au
// besoin). Les sessions en cours de la personne sont fermées.
export async function setTemporaryPassword(formData: FormData) {
  await requireAccess("utilisateurs", "edit");
  const email = String(formData.get("email") ?? "").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const problem = passwordProblem(password, email);
  if (problem) redirect(`/utilisateurs?erreur=mdp&detail=${encodeURIComponent(problem)}`);
  const admin = adminClient();
  if (!admin || !email) redirect("/utilisateurs?erreur=service");
  const existing = await findAuthUser(admin!, email);
  const res = existing
    ? await admin!.auth.admin.updateUserById(existing.id, { password })
    : await admin!.auth.admin.createUser({ email, password, email_confirm: true });
  if (res.error) redirect(`/utilisateurs?erreur=mdp&detail=${encodeURIComponent(res.error.message)}`);
  await prisma.user.update({ where: { email }, data: { verifiedSessions: [] } });
  redirect("/utilisateurs?mdp=1");
}

// Prépare un lien pour que la personne choisisse elle-même son mot de passe.
// Le lien n'est pas envoyé par e-mail (limité par Supabase) : il est montré
// une seule fois au super administrateur, qui le transmet (WhatsApp…).
export async function sendPasswordLink(formData: FormData) {
  await requireAccess("utilisateurs", "edit");
  const email = String(formData.get("email") ?? "").toLowerCase();
  const admin = adminClient();
  if (!admin || !email) redirect("/utilisateurs?erreur=service");
  if (!(await findAuthUser(admin!, email))) {
    // Compte de connexion pas encore créé : il l'est, sans mot de passe utilisable.
    await admin!.auth.admin.createUser({ email, email_confirm: true });
  }
  const { data, error } = await admin!.auth.admin.generateLink({ type: "recovery", email });
  const hashed = data?.properties?.hashed_token;
  if (error || !hashed) redirect("/utilisateurs?erreur=service");
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const link = `${origin}/auth/callback?type=recovery&token_hash=${encodeURIComponent(hashed!)}`;
  (await cookies()).set(PASSWORD_LINK_COOKIE, JSON.stringify({ email, link }), { httpOnly: true, secure: true, sameSite: "strict", path: "/utilisateurs", maxAge: 300 });
  redirect("/utilisateurs?lien=1");
}
