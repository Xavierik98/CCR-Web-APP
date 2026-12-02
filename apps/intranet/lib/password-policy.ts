// Politique de mot de passe (ISO/IEC 27002 § 5.17, recommandations ANSSI) :
// 12 caractères, quatre familles de caractères, ni suite répétée, ni mot de
// passe courant, ni reprise de l'adresse e-mail.
const COMMON = ["password", "motdepasse", "azerty", "qwerty", "123456", "admin", "ccrfamille", "jesus", "soleil", "bonjour"];

export const PASSWORD_RULES = "12 caractères au moins, avec une majuscule, une minuscule, un chiffre et un caractère spécial.";

export function passwordProblem(pw: string, email?: string) {
  if (pw.length < 12) return "Le mot de passe doit contenir au moins 12 caractères.";
  if (pw.length > 128) return "Le mot de passe ne doit pas dépasser 128 caractères.";
  if (!/[a-z]/.test(pw)) return "Ajoutez au moins une lettre minuscule.";
  if (!/[A-Z]/.test(pw)) return "Ajoutez au moins une lettre majuscule.";
  if (!/\d/.test(pw)) return "Ajoutez au moins un chiffre.";
  if (!/[^A-Za-z0-9]/.test(pw)) return "Ajoutez au moins un caractère spécial (par exemple ! ? @ # - _).";
  if (/(.)\1\1/.test(pw)) return "Évitez de répéter trois fois de suite le même caractère.";
  const lower = pw.toLowerCase();
  if (COMMON.some((w) => lower.includes(w))) return "Ce mot de passe est trop courant : choisissez-en un autre.";
  const local = email?.split("@")[0]?.toLowerCase();
  if (local && local.length >= 4 && lower.includes(local)) return "Le mot de passe ne doit pas reprendre votre adresse e-mail.";
  return null;
}

// Critères affichés sous le champ, dans l'ordre de la jauge de couleur.
export const PASSWORD_CHECKS: { label: string; test: (pw: string) => boolean }[] = [
  { label: "12 caractères", test: (pw) => pw.length >= 12 },
  { label: "une minuscule", test: (pw) => /[a-z]/.test(pw) },
  { label: "une majuscule", test: (pw) => /[A-Z]/.test(pw) },
  { label: "un chiffre", test: (pw) => /\d/.test(pw) },
  { label: "un caractère spécial", test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];
