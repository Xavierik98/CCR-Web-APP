"use server";

import { prisma } from "@ccr/database";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { recordAuthEvent, requestInfo, sessionIdFromToken } from "@/lib/audit";
import { STEP_COOKIE, passwordProblem, readStep, signStep } from "@/lib/login-step";
import { createSupabaseServerClient } from "@/lib/supabase";

async function origin() {
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
}

// Étape 1 : e-mail et mot de passe. S'ils sont bons, la session n'est pas
// encore ouverte : un code est envoyé par e-mail (étape 2).
export async function loginPassword(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) redirect("/login?erreur=champs");
  const allowed = await prisma.user.findUnique({ where: { email } });
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login");
  const { error } = allowed ? await supabase!.auth.signInWithPassword({ email, password }) : { error: true };
  if (error) {
    await recordAuthEvent("LOGIN_FAILED", email, allowed?.id);
    redirect("/login?erreur=identifiants");
  }
  // Le mot de passe seul n'ouvre pas l'intranet : la session est refermée
  // et le code à usage unique est envoyé.
  await supabase!.auth.signOut({ scope: "local" });
  const sent = await supabase!.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  if (sent.error) redirect(`/login?erreur=${sent.error.status === 429 ? "trop" : "envoi"}`);
  await recordAuthEvent("LINK_SENT", email, allowed!.id);
  (await cookies()).set(STEP_COOKIE, signStep(email), { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 600 });
  redirect("/login/code");
}

// Étape 2 : code reçu par e-mail. La session ouverte ici est la seule que
// l'intranet accepte (enregistrée comme vérifiée).
export async function verifyCode(formData: FormData) {
  const jar = await cookies();
  const email = readStep(jar.get(STEP_COOKIE)?.value);
  if (!email) redirect("/login?erreur=delai");
  const token = String(formData.get("code") ?? "").replace(/\s/g, "");
  const supabase = await createSupabaseServerClient();
  const { data, error } = (await supabase?.auth.verifyOtp({ email: email!, token, type: "email" })) ?? { data: null, error: true };
  if (error || !data?.session) {
    await recordAuthEvent("LOGIN_FAILED", email!);
    redirect("/login/code?erreur=code");
  }
  const sessionId = sessionIdFromToken(data!.session!.access_token);
  const user = await prisma.user.findUnique({ where: { email: email! } });
  if (!user || !sessionId) redirect("/login?erreur=acces");
  const info = await requestInfo();
  await prisma.user.update({
    where: { id: user!.id },
    data: {
      verifiedSessions: [sessionId!, ...user!.verifiedSessions.filter((s) => s !== sessionId)].slice(0, 5),
      lastSessionId: sessionId,
      lastLoginAt: new Date(),
      lastSeenAt: new Date(),
      lastSeenIp: info.ip,
      lastSeenCity: info.city,
      lastSeenCountry: info.country,
      lastSeenDevice: info.device,
    },
  });
  await recordAuthEvent("LOGIN", email!, user!.id);
  jar.delete(STEP_COOKIE);
  redirect("/tableau-de-bord");
}

export async function resendCode() {
  const email = readStep((await cookies()).get(STEP_COOKIE)?.value);
  if (!email) redirect("/login?erreur=delai");
  const supabase = await createSupabaseServerClient();
  const sent = await supabase?.auth.signInWithOtp({ email: email!, options: { shouldCreateUser: false } });
  redirect(`/login/code?${sent?.error ? (sent.error.status === 429 ? "erreur=trop" : "erreur=envoi") : "renvoye=1"}`);
}

// Mot de passe oublié (ou première connexion) : lien de réinitialisation par
// e-mail. La réponse est la même que l'adresse ait un accès ou non.
export async function forgotPassword(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email) redirect("/login/mot-de-passe-oublie?erreur=email");
  const allowed = await prisma.user.findUnique({ where: { email } });
  if (allowed) {
    const supabase = await createSupabaseServerClient();
    const res = await supabase?.auth.resetPasswordForEmail(email, { redirectTo: `${await origin()}/auth/callback?type=recovery` });
    if (res?.error?.status === 429) redirect("/login/mot-de-passe-oublie?erreur=trop");
    await recordAuthEvent("LINK_SENT", email, allowed.id);
  } else {
    await recordAuthEvent("LINK_REFUSED", email);
  }
  redirect("/login/mot-de-passe-oublie?envoye=1");
}

// Nouveau mot de passe, depuis le lien reçu par e-mail. On se reconnecte
// ensuite normalement (mot de passe puis code).
export async function setNewPassword(formData: FormData) {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const problem = passwordProblem(password);
  if (problem) redirect(`/login/nouveau-mot-de-passe?erreur=${encodeURIComponent(problem)}`);
  if (password !== confirm) redirect(`/login/nouveau-mot-de-passe?erreur=${encodeURIComponent("Les deux mots de passe ne sont pas identiques.")}`);
  const supabase = await createSupabaseServerClient();
  const { error } = (await supabase?.auth.updateUser({ password })) ?? { error: true };
  if (error) redirect("/login/mot-de-passe-oublie?erreur=lien");
  await supabase?.auth.signOut({ scope: "local" });
  redirect("/login?change=1");
}

export async function signOut() {
  const user = await getCurrentUser();
  if (user) await recordAuthEvent("LOGOUT", user.email, user.id);
  const supabase = await createSupabaseServerClient();
  await supabase?.auth.signOut();
  redirect("/login");
}
