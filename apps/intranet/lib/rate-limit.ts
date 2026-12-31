import { createHash } from "node:crypto";
import { prisma, type AuthEventType } from "@ccr/database";
import { headers } from "next/headers";
import { requestInfo } from "./audit";
import { pushToUsers } from "./push";

// Limite de requêtes : au-delà de `limit` tentatives d'une même action
// depuis une même adresse IP (et, si donné, pour un même e-mail) pendant
// `windowSec` secondes, la requête est refusée. L'adresse est hachée avant
// d'être enregistrée. Requêtes SQL paramétrées uniquement.

const hash = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 40);

export async function clientIp() {
  const h = await headers();
  return (h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0] ?? "").trim() || "inconnue";
}

export async function rateLimit(action: string, limit: number, windowSec: number, subject = ""): Promise<boolean> {
  const ip = await clientIp();
  const key = `${action}:${hash(`${ip}|${subject.toLowerCase()}`)}`;
  try {
    const rows = await prisma.$queryRaw<{ count: number }[]>`
      INSERT INTO "RateLimit" ("key", "count", "resetAt")
      VALUES (${key}, 1, now() + make_interval(secs => ${windowSec}::float8))
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE WHEN "RateLimit"."resetAt" < now() THEN 1 ELSE "RateLimit"."count" + 1 END,
        "resetAt" = CASE WHEN "RateLimit"."resetAt" < now() THEN now() + make_interval(secs => ${windowSec}::float8) ELSE "RateLimit"."resetAt" END
      RETURNING "count"`;
    const count = Number(rows[0]?.count ?? 0);
    // Ménage occasionnel des compteurs expirés.
    if (Math.random() < 0.02) await prisma.rateLimit.deleteMany({ where: { resetAt: { lt: new Date(Date.now() - 86400000) } } });
    if (count > limit) {
      // Une seule trace par fenêtre : au premier dépassement.
      if (count === limit + 1) await securityEvent("RATE_LIMITED", `${action}${subject ? ` (${subject.slice(0, 80)})` : ""}`, { alert: true });
      return false;
    }
    return true;
  } catch (error) {
    // Base indisponible : on n'empêche pas de travailler, mais on le signale.
    console.error("Limite de requêtes indisponible", error);
    return true;
  }
}

// Journal des activités suspectes (visible dans « Connexions ») ; alerte le
// super administrateur par notification, au plus une fois par heure et par motif.
export async function securityEvent(type: AuthEventType, label: string, opts: { userId?: string | null; alert?: boolean } = {}) {
  try {
    const info = await requestInfo();
    await prisma.authEvent.create({ data: { type, email: label.slice(0, 200), userId: opts.userId ?? null, ...info } });
    if (opts.alert) {
      const key = `alerte:${hash(`${type}|${label}`)}`;
      const rows = await prisma.$queryRaw<{ count: number }[]>`
        INSERT INTO "RateLimit" ("key", "count", "resetAt") VALUES (${key}, 1, now() + interval '1 hour')
        ON CONFLICT ("key") DO UPDATE SET "count" = CASE WHEN "RateLimit"."resetAt" < now() THEN 1 ELSE "RateLimit"."count" + 1 END,
          "resetAt" = CASE WHEN "RateLimit"."resetAt" < now() THEN now() + interval '1 hour' ELSE "RateLimit"."resetAt" END
        RETURNING "count"`;
      if (Number(rows[0]?.count) === 1) {
        const admins = await prisma.user.findMany({ where: { role: "SUPER_ADMIN" }, select: { id: true } });
        await pushToUsers(admins.map((a) => a.id), {
          title: "Activité suspecte",
          body: `${label}${info.city ? ` · ${info.city}` : ""}${info.country ? ` (${info.country})` : ""}`,
          kind: "securite", href: "/utilisateurs/connexions#securite",
          tag: key,
        });
      }
    }
  } catch (error) {
    console.error("Journal de sécurité : écriture impossible", error);
  }
}
