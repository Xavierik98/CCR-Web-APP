import { prisma } from "@ccr/database";

let ready: Promise<unknown> | null = null;

// Les migrations ne sont pas appliquées au déploiement : la valeur ONLINE est
// ajoutée à la base la première fois qu'elle sert (sans effet si elle existe).
export function ensureOnlineMethod() {
  ready ??= prisma.$executeRawUnsafe(`ALTER TYPE "CheckInMethod" ADD VALUE IF NOT EXISTS 'ONLINE'`).catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}
