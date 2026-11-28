import type { Role } from "@ccr/database";
import { createSupabaseServerClient } from "./supabase";

// Rôles qui touchent à des données sensibles (finances, séjour, membres,
// accès) : double authentification obligatoire (code d'une application
// d'authentification). Désactivable en urgence avec MFA_ENFORCEMENT=off.
export const MFA_ROLES: Role[] = ["SUPER_ADMIN", "PASTOR", "TREASURER", "SOCIAL_SUPPORT", "YOUTH_LEADER", "ADMIN", "SECRETARY"];

export function mfaRequired(role: Role) {
  return process.env.MFA_ENFORCEMENT !== "off" && MFA_ROLES.includes(role);
}

// Niveau d'assurance de la session : aal2 = code vérifié ; nextLevel aal2 =
// une application est déjà enregistrée (il faut saisir le code), sinon il
// faut d'abord l'activer.
export async function assurance() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  return data ?? null;
}
