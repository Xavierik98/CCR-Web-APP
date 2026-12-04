import { createClient } from "@supabase/supabase-js";

// Comptes de connexion (Supabase Auth) : création, lien pour choisir son mot
// de passe, changement d'adresse. Côté serveur uniquement (clé de service).
export function authAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
}

export type AuthInfo = { id: string; lastSignIn: string | null };

// Tous les comptes de connexion, par adresse (minuscules).
export async function authAccounts(): Promise<Map<string, AuthInfo> | null> {
  const admin = authAdmin();
  if (!admin) return null;
  const map = new Map<string, AuthInfo>();
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) return null;
    for (const u of data.users) if (u.email) map.set(u.email.toLowerCase(), { id: u.id, lastSignIn: u.last_sign_in_at ?? null });
    if (data.users.length < 200) break;
  }
  return map;
}

export async function findAuthAccount(email: string) {
  return (await authAccounts())?.get(email.toLowerCase()) ?? null;
}

// Crée le compte de connexion s'il n'existe pas (sans mot de passe utilisable :
// la personne le choisit avec le lien).
export async function ensureAuthAccount(email: string) {
  const admin = authAdmin();
  if (!admin) return false;
  if (await findAuthAccount(email)) return true;
  const { error } = await admin.auth.admin.createUser({ email, email_confirm: true });
  return !error || /already/i.test(error.message);
}

// Lien à usage unique pour choisir son mot de passe (compte créé au besoin).
export async function passwordLink(email: string, origin: string) {
  const admin = authAdmin();
  if (!admin || !(await ensureAuthAccount(email))) return null;
  const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email });
  const hashed = data?.properties?.hashed_token;
  if (error || !hashed) return null;
  return `${origin}/auth/callback?type=recovery&token_hash=${encodeURIComponent(hashed)}`;
}

// Change l'adresse d'un compte de connexion existant (faute de frappe corrigée).
export async function renameAuthAccount(oldEmail: string, newEmail: string) {
  const admin = authAdmin();
  const existing = admin ? await findAuthAccount(oldEmail) : null;
  if (!admin || !existing) return;
  await admin.auth.admin.updateUserById(existing.id, { email: newEmail, email_confirm: true });
}
