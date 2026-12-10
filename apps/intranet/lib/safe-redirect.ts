// Adresse de retour fournie par un formulaire : uniquement un chemin de
// l'intranet (« /… »), jamais une autre adresse (« //site », « https:// »,
// « /\site »), pour empêcher les redirections vers un site piégé.
export function safePath(value: unknown, fallback: string) {
  const v = typeof value === "string" ? value.trim() : "";
  if (!v.startsWith("/") || v.startsWith("//") || v.startsWith("/\\") || /[\r\n\t]/.test(v) || /^\/[^/]*:/.test(v)) return fallback;
  return v.slice(0, 500);
}
