-- Copie des fiches retirées par une fusion de doublons (gardée 90 jours).
CREATE TABLE IF NOT EXISTS "MergeLog" ("id" TEXT NOT NULL, "keptId" TEXT NOT NULL, "removedId" TEXT NOT NULL, "snapshot" JSONB NOT NULL, "mergedBy" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "MergeLog_pkey" PRIMARY KEY ("id"));
ALTER TABLE "MergeLog" ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN REVOKE ALL ON "MergeLog" FROM anon, authenticated; EXCEPTION WHEN undefined_object THEN NULL; END $$;
