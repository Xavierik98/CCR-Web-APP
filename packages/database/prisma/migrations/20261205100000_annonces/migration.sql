-- Annonces programmées (canal d'annonces WhatsApp de la communauté).
DO $$ BEGIN
  CREATE TYPE "AnnouncementStatus" AS ENUM ('SCHEDULED', 'REMINDED', 'PUBLISHED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE TABLE IF NOT EXISTS "Announcement" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "images" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "scheduledAt" TIMESTAMP(3) NOT NULL,
  "repeatWeekly" BOOLEAN NOT NULL DEFAULT false,
  "status" "AnnouncementStatus" NOT NULL DEFAULT 'SCHEDULED',
  "remindedAt" TIMESTAMP(3),
  "publishedAt" TIMESTAMP(3),
  "publishedBy" TEXT,
  "createdBy" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Announcement_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "Announcement_status_scheduledAt_idx" ON "Announcement"("status", "scheduledAt");
ALTER TABLE "Announcement" ENABLE ROW LEVEL SECURITY;
SELECT count(*) AS annonces FROM information_schema.tables WHERE table_name = 'Announcement';
