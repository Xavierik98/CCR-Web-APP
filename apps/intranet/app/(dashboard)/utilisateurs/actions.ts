"use server";

import { prisma, type Role } from "@ccr/database";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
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

// Téléphone perdu ou changé : le super administrateur retire la double
// authentification d'un compte ; la personne la réactive à sa prochaine connexion.
export async function resetMfa(formData: FormData) {
  await requireAccess("utilisateurs", "edit");
  const email = String(formData.get("email") ?? "").toLowerCase();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  if (!url || !key || !email) redirect("/utilisateurs?erreur=mfa");
  const admin = createClient(url!, key!, { auth: { persistSession: false, autoRefreshToken: false } });
  let userId: string | null = null;
  for (let page = 1; page <= 20 && !userId; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error || !data.users.length) break;
    userId = data.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
  }
  if (!userId) redirect("/utilisateurs?erreur=mfa-compte");
  const { data: factors } = await admin.auth.admin.mfa.listFactors({ userId: userId! });
  for (const f of factors?.factors ?? []) await admin.auth.admin.mfa.deleteFactor({ id: f.id, userId: userId! });
  redirect("/utilisateurs?mfa=1");
}
