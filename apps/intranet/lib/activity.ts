// Témoin de dernière activité, lu par le middleware pour la déconnexion
// après 15 minutes sans activité.
export const ACTIVITY_COOKIE = "ccr_activite";
export const ACTIVITY_COOKIE_OPTIONS = { httpOnly: true, secure: true, sameSite: "lax" as const, path: "/" };
