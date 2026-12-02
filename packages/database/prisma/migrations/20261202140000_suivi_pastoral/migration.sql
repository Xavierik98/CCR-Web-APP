-- Suivi pastoral : niveau d'avancement de chaque personne suivie.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'FollowUpStatus') THEN
    CREATE TYPE "FollowUpStatus" AS ENUM ('TO_CONTACT', 'CONTACTED', 'MET', 'REGULAR', 'INTEGRATED', 'TO_FOLLOW_UP');
  END IF;
END $$;

ALTER TABLE "Member"
  ADD COLUMN IF NOT EXISTS "followUpStatus" "FollowUpStatus",
  ADD COLUMN IF NOT EXISTS "followUpNote" TEXT,
  ADD COLUMN IF NOT EXISTS "followUpAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "followUpBy" TEXT;

-- Rôles fusionnés : « Responsable » (département ou groupe) et « Présences ».
UPDATE "User" SET role = 'DEPARTMENT_LEADER' WHERE role = 'GROUP_LEADER';
UPDATE "User" SET role = 'COMMUNICATION' WHERE role = 'ATTENDANCE_MANAGER';
