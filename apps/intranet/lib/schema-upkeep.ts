import { prisma } from "@ccr/database";

// Colonnes ajoutées depuis la dernière migration passée sur la base de
// production : appliquées au démarrage du serveur, avant toute requête
// (instructions constantes et idempotentes, sans donnée extérieure).
export const NATIONALITY_DDL = [
  `ALTER TABLE "Member" ADD COLUMN IF NOT EXISTS "nationality" TEXT`,
  `ALTER TABLE "MemberSubmission" ADD COLUMN IF NOT EXISTS "nationality" TEXT`,
  `CREATE INDEX IF NOT EXISTS "Member_nationality_idx" ON "Member"("nationality")`,
  // Reprise des nationalités déjà écrites dans le message des fiches et dans
  // les notes des membres (« Nationalité : … »).
  `UPDATE "MemberSubmission" SET "nationality" = btrim(substring("message" from 'Nationalité : ([^\n]+)')) WHERE "nationality" IS NULL AND "message" LIKE '%Nationalité : %'`,
  `UPDATE "Member" m SET "nationality" = s."nationality" FROM "MemberSubmission" s WHERE s."memberId" = m."id" AND m."nationality" IS NULL AND s."nationality" IS NOT NULL`,
  `UPDATE "Member" SET "nationality" = btrim(substring("notes" from 'Nationalité : ([^\n]+)')) WHERE "nationality" IS NULL AND "notes" LIKE '%Nationalité : %'`,
];

// Table des clés Face ID (aussi créée au premier usage si besoin).
export const PASSKEY_DDL = [
  `CREATE TABLE IF NOT EXISTS "Passkey" ("id" TEXT NOT NULL, "userId" TEXT NOT NULL, "credentialId" TEXT NOT NULL, "publicKey" BYTEA NOT NULL, "counter" INTEGER NOT NULL DEFAULT 0, "transports" TEXT[] DEFAULT ARRAY[]::TEXT[], "deviceName" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "lastUsedAt" TIMESTAMP(3), CONSTRAINT "Passkey_pkey" PRIMARY KEY ("id"))`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "Passkey_credentialId_key" ON "Passkey"("credentialId")`,
  `CREATE INDEX IF NOT EXISTS "Passkey_userId_idx" ON "Passkey"("userId")`,
  `DO $$ BEGIN ALTER TABLE "Passkey" ADD CONSTRAINT "Passkey_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE; EXCEPTION WHEN duplicate_object THEN NULL; END $$`,
  `ALTER TABLE "Passkey" ENABLE ROW LEVEL SECURITY`,
  `DO $$ BEGIN REVOKE ALL ON "Passkey" FROM anon, authenticated; EXCEPTION WHEN undefined_object THEN NULL; END $$`,
];

// Copie des fiches retirées par une fusion.
export const MERGE_LOG_DDL = [
  `CREATE TABLE IF NOT EXISTS "MergeLog" ("id" TEXT NOT NULL, "keptId" TEXT NOT NULL, "removedId" TEXT NOT NULL, "snapshot" JSONB NOT NULL, "mergedBy" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "MergeLog_pkey" PRIMARY KEY ("id"))`,
  `ALTER TABLE "MergeLog" ENABLE ROW LEVEL SECURITY`,
  `DO $$ BEGIN REVOKE ALL ON "MergeLog" FROM anon, authenticated; EXCEPTION WHEN undefined_object THEN NULL; END $$`,
];

export async function upgradeSchema() {
  try {
    // Une seule lecture quand tout est déjà en place (cas normal).
    const [state] = await prisma.$queryRaw<{ nationality: boolean; passkey: boolean; merge: boolean }[]>`
      SELECT
        (SELECT count(*) FROM information_schema.columns WHERE table_schema = 'public' AND column_name = 'nationality' AND table_name IN ('Member', 'MemberSubmission')) = 2 AS nationality,
        to_regclass('public."Passkey"') IS NOT NULL AS passkey,
        to_regclass('public."MergeLog"') IS NOT NULL AS merge`;
    // La reprise des nationalités ne tourne qu'une fois, avec la création du
    // champ : une valeur effacée ensuite à la main ne revient pas.
    if (!state.nationality) await prisma.$transaction(NATIONALITY_DDL.map((sql) => prisma.$executeRawUnsafe(sql)));
    if (!state.passkey) await prisma.$transaction(PASSKEY_DDL.map((sql) => prisma.$executeRawUnsafe(sql)));
    if (!state.merge) await prisma.$transaction(MERGE_LOG_DDL.map((sql) => prisma.$executeRawUnsafe(sql)));
  } catch (e) {
    console.error("[schéma] mise à niveau impossible :", e instanceof Error ? e.message : e);
  }
}
