// ISO 27005 pwd: min 12 chars, upper, lower, number, special
export function validatePassword(pwd: string): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  if (pwd.length < 12) errors.push("Min 12 caractères");
  if (!/[A-Z]/.test(pwd)) errors.push("Au moins 1 majuscule");
  if (!/[a-z]/.test(pwd)) errors.push("Au moins 1 minuscule");
  if (!/[0-9]/.test(pwd)) errors.push("Au moins 1 chiffre");
  if (!/[!@#$%^&*]/.test(pwd)) errors.push("Au moins 1 caractère spécial (!@#$%^&*)");

  return { valid: errors.length === 0, errors };
}
