-- Leads des cultes (Louange) et lien du groupe WhatsApp des départements.
-- À exécuter une fois dans Supabase > SQL Editor, après 2026-12-02_departements.sql ;
-- peut être relancé sans effet de bord.

BEGIN;

CREATE TABLE IF NOT EXISTS "ServiceLead" (
    "id" TEXT NOT NULL,
    "departmentId" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ServiceLead_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "ServiceLead_departmentId_day_key" ON "ServiceLead"("departmentId", "day");

CREATE TABLE IF NOT EXISTS "DepartmentSetting" (
    "departmentId" TEXT NOT NULL,
    "whatsappGroupUrl" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "DepartmentSetting_pkey" PRIMARY KEY ("departmentId")
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ServiceLead_departmentId_fkey') THEN
    ALTER TABLE "ServiceLead" ADD CONSTRAINT "ServiceLead_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ServiceLead_memberId_fkey') THEN
    ALTER TABLE "ServiceLead" ADD CONSTRAINT "ServiceLead_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "Member"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DepartmentSetting_departmentId_fkey') THEN
    ALTER TABLE "DepartmentSetting" ADD CONSTRAINT "DepartmentSetting_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

COMMIT;
