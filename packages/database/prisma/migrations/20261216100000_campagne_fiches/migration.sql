-- Campagne de mise à jour des fiches (dates de début et de fin) et enfants
-- déclarés par un parent dans « Ma fiche ».
CREATE TABLE "AppSetting" (
  "key" TEXT NOT NULL,
  "value" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedBy" TEXT,
  CONSTRAINT "AppSetting_pkey" PRIMARY KEY ("key")
);
ALTER TABLE "AppSetting" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON "AppSetting" FROM anon, authenticated;
ALTER TABLE "MemberSubmission" ADD COLUMN "children" JSONB NOT NULL DEFAULT '[]';
