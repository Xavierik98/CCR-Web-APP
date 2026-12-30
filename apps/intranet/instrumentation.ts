// Vérification des variables d'environnement au démarrage du serveur :
// signale celles qui manquent, et toute variable secrète exposée par erreur au
// navigateur (préfixe NEXT_PUBLIC_).
export async function register() {
  // Mise à niveau du schéma (nationalité, clés Face ID) avant de servir.
  if (process.env.NEXT_RUNTIME === "nodejs" && (process.env.POSTGRES_PRISMA_URL ?? process.env.DATABASE_URL)) {
    const { upgradeSchema } = await import("./lib/schema-upkeep");
    await upgradeSchema();
  }
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const required = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "CRON_SECRET", "VAPID_PRIVATE_KEY", "NEXT_PUBLIC_VAPID_PUBLIC_KEY"];
  const db = process.env.POSTGRES_PRISMA_URL ?? process.env.DATABASE_URL;
  const missing = required.filter((k) => !process.env[k]);
  if (!db) missing.push("POSTGRES_PRISMA_URL / DATABASE_URL");
  if (process.env.VERCEL && missing.length) console.warn(`[sécurité] Variables manquantes : ${missing.join(", ")}`);
  const leaked = Object.keys(process.env).filter((k) => k.startsWith("NEXT_PUBLIC_") && /SECRET|SERVICE_ROLE|PRIVATE|PASSWORD|TOKEN/i.test(k));
  if (leaked.length) console.error(`[sécurité] Variables secrètes exposées au navigateur : ${leaked.join(", ")}`);
  if (process.env.VERCEL && process.env.LOGIN_EMAIL_STEP === "off") console.warn("[sécurité] Vérification par code e-mail désactivée (LOGIN_EMAIL_STEP=off).");
}
