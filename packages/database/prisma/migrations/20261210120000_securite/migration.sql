-- Sécurité : limite de requêtes (compteurs par action et par adresse IP
-- hachée) et nouveaux types d'événements surveillés.
CREATE TABLE "RateLimit" (
  "key" TEXT NOT NULL,
  "count" INTEGER NOT NULL DEFAULT 0,
  "resetAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key")
);
CREATE INDEX "RateLimit_resetAt_idx" ON "RateLimit"("resetAt");
ALTER TABLE "RateLimit" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "RateLimit" FROM anon, authenticated;
ALTER TYPE "AuthEventType" ADD VALUE IF NOT EXISTS 'RATE_LIMITED';
ALTER TYPE "AuthEventType" ADD VALUE IF NOT EXISTS 'ACCESS_DENIED';
ALTER TYPE "AuthEventType" ADD VALUE IF NOT EXISTS 'CODE_FAILED';
