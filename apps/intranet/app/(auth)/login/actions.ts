"use server";

import { prisma } from "@ccr/database";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { ACTIVITY_COOKIE } from "@/lib/activity";
import { recordAuthEvent } from "@/lib/audit";
import { rateLimit, securityEvent } from "@/lib/rate-limit";
import { flash } from "@/lib/flash";
import { ensureAuthAccount, findAuthAccount } from "@/lib/auth-accounts";
import { markVerified, revokeSessions } from "@/lib/login-verify";
import { STEP_COOKIE, passwordProblem, readStep, signStep } from "@/lib/login-step";
import { createSupabaseServerClient } from "@/lib/supabase";

// Adresse de l'intranet pour les liens envoyés par e-mail : jamais déduite
// d'un en-tête « Host » arbitraire (sinon un lien piégé pourrait partir).
const KNOWN_HOSTS = ["ccr-famille-intranet.vercel.app", process.env.VERCEL_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL].filter(Boolean);
async function origin() {
  const h = await headers();
  const host = h.get("host") ?? "";
  if (KNOWN_HOSTS.includes(host)) return `https://${host}`;
  if (/^localhost(:\d+)?$/.test(host)) return `http://${host}`;
  return "https://ccr-famille-intranet.vercel.app";
}

// Étape 1 : e-mail et mot de passe. S'ils sont bons, la session n'est pas
// encore ouverte : un code est envoyé par e-mail (étape 2).
export async function loginPassword(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) redirect("/login?erreur=champs");
  // Limite : 10 essais par quart d'heure depuis une même adresse, 5 par compte.
  if (!(await rateLimit("connexion", 10, 900)) || !(await rateLimit("connexion-compte", 5, 900, email))) redirect("/login?erreur=trop");
  const allowed = await prisma.user.findUnique({ where: { email } });
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login");
  const { error } = allowed ? await supabase!.auth.signInWithPassword({ email, password }) : { error: true };
  if (error) {
    await recordAuthEvent("LOGIN_FAILED", email, allowed?.id);
    // Accès donné mais mot de passe jamais créé : on le dit clairement.
    if (allowed && !(await findAuthAccount(email).catch(() => true))) redirect(`/login?erreur=premiere&email=${encodeURIComponent(email)}`);
    redirect("/login?erreur=identifiants");
  }
  // Mot de passe juste mais trop faible pour la politique actuelle : la
  // session ne sert qu'à le remplacer (l'intranet exige ensuite le code).
  if (passwordProblem(password, email)) redirect("/login/nouveau-mot-de-passe?raison=politique");
  // Interrupteur de secours (variable LOGIN_EMAIL_STEP=off sur Vercel) : tant
  // qu'aucun service d'envoi d'e-mails n'est branché, Supabase limite les
  // envois à 2 par heure ; le mot de passe suffit alors, temporairement.
  if (process.env.LOGIN_EMAIL_STEP === "off") {
    const { data: s } = await supabase!.auth.getSession();
    if (s.session && (await markVerified(email, s.session.access_token))) redirect("/tableau-de-bord");
  }
  // Le mot de passe seul n'ouvre pas l'intranet : la session est refermée
  // et le code à usage unique est envoyé.
  await supabase!.auth.signOut({ scope: "local" });
  const sent = await supabase!.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: `${await origin()}/auth/callback?etape=code` } });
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
  if (!(await rateLimit("code", 8, 900, email!))) redirect("/login/code?erreur=trop");
  const token = String(formData.get("code") ?? "").replace(/\s/g, "").slice(0, 12);
  const supabase = await createSupabaseServerClient();
  const { data, error } = (await supabase?.auth.verifyOtp({ email: email!, token, type: "email" })) ?? { data: null, error: true };
  if (error || !data?.session) {
    await securityEvent("CODE_FAILED", email!);
    redirect("/login/code?erreur=code");
  }
  if (!(await markVerified(email!, data!.session!.access_token))) redirect("/login?erreur=acces");
  jar.delete(STEP_COOKIE);
  redirect("/tableau-de-bord");
}

export async function resendCode() {
  const email = readStep((await cookies()).get(STEP_COOKIE)?.value);
  if (!email) redirect("/login?erreur=delai");
  if (!(await rateLimit("renvoi-code", 3, 600, email!))) redirect("/login/code?erreur=trop");
  const supabase = await createSupabaseServerClient();
  const sent = await supabase?.auth.signInWithOtp({ email: email!, options: { shouldCreateUser: false, emailRedirectTo: `${await origin()}/auth/callback?etape=code` } });
  redirect(`/login/code?${sent?.error ? (sent.error.status === 429 ? "erreur=trop" : "erreur=envoi") : "renvoye=1"}`);
}

// Mot de passe oublié (ou première connexion) : lien de réinitialisation par
// e-mail. La réponse est la même que l'adresse ait un accès ou non.
export async function forgotPassword(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email || email.length > 200) redirect("/login/mot-de-passe-oublie?erreur=email");
  if (!(await rateLimit("oubli", 5, 3600)) || !(await rateLimit("oubli-compte", 3, 3600, email))) redirect("/login/mot-de-passe-oublie?erreur=trop");
  const allowed = await prisma.user.findUnique({ where: { email } });
  if (allowed) {
    // Première fois : le compte de connexion est créé pour que le lien
    // « choisir mon mot de passe » puisse partir.
    await ensureAuthAccount(email).catch(() => false);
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
  if (!(await rateLimit("nouveau-mot-de-passe", 10, 3600))) redirect("/login/nouveau-mot-de-passe?erreur=trop");
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  const supabase = await createSupabaseServerClient();
  const { data: current } = (await supabase?.auth.getUser()) ?? { data: { user: null } };
  const problem = passwordProblem(password, current.user?.email);
  if (problem) redirect(`/login/nouveau-mot-de-passe?erreur=${flash(problem)}`);
  if (password !== confirm) redirect(`/login/nouveau-mot-de-passe?erreur=${flash("Les deux mots de passe ne sont pas identiques.")}`);
  if (!current.user) redirect("/login/mot-de-passe-oublie?erreur=lien");
  const { error } = (await supabase?.auth.updateUser({ password })) ?? { error: { message: "service indisponible" } };
  if (error) {
    const detail = /same|different/i.test(error.message)
      ? "Choisissez un mot de passe différent de l'ancien."
      : `Le changement n'a pas abouti (${error.message}). Réessayez ou demandez un lien au super administrateur.`;
    redirect(`/login/nouveau-mot-de-passe?erreur=${flash(detail)}`);
  }
  if (current.user.email) await revokeSessions(current.user.email.toLowerCase());
  await supabase?.auth.signOut({ scope: "local" });
  redirect("/login?change=1");
}

export async function signOutInactive() {
  (await cookies()).delete(ACTIVITY_COOKIE);
  const user = await getCurrentUser();
  if (user) await recordAuthEvent("LOGOUT", user.email, user.id);
  const supabase = await createSupabaseServerClient();
  await supabase?.auth.signOut();
  redirect("/login");
}

export async function signOut() {
  (await cookies()).delete(ACTIVITY_COOKIE);
  const user = await getCurrentUser();
  if (user) await recordAuthEvent("LOGOUT", user.email, user.id);
  const supabase = await createSupabaseServerClient();
  await supabase?.auth.signOut();
  redirect("/login");
}
