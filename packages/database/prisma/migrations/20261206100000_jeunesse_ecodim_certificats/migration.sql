-- Lien Zoom, sous-groupes (Eden, Bethel), leçons de l'Écodim, certificats.
ALTER TABLE "DepartmentSetting" ADD COLUMN IF NOT EXISTS "meetingUrl" TEXT;
ALTER TABLE "DepartmentEvent" ADD COLUMN IF NOT EXISTS "subgroupId" TEXT;
ALTER TABLE "DepartmentMembership" ADD COLUMN IF NOT EXISTS "subgroupId" TEXT;
CREATE TABLE IF NOT EXISTS "DepartmentSubgroup" (
  "id" TEXT NOT NULL, "departmentId" TEXT NOT NULL, "name" TEXT NOT NULL, "description" TEXT, "leaderMemberId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "DepartmentSubgroup_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "DepartmentSubgroup_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "DepartmentSubgroup_departmentId_name_key" ON "DepartmentSubgroup"("departmentId", "name");
CREATE TABLE IF NOT EXISTS "EcodimLesson" (
  "id" TEXT NOT NULL, "departmentId" TEXT NOT NULL, "title" TEXT NOT NULL, "summary" TEXT, "kind" TEXT NOT NULL DEFAULT 'LECON',
  "plannedFor" TIMESTAMP(3), "position" INTEGER NOT NULL DEFAULT 0, "done" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "EcodimLesson_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "EcodimLesson_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "EcodimLesson_departmentId_position_idx" ON "EcodimLesson"("departmentId", "position");
CREATE TABLE IF NOT EXISTS "EcodimProgress" (
  "id" TEXT NOT NULL, "lessonId" TEXT NOT NULL, "memberId" TEXT NOT NULL, "level" TEXT NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedBy" TEXT,
  CONSTRAINT "EcodimProgress_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "EcodimProgress_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "EcodimLesson"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "EcodimProgress_lessonId_memberId_key" ON "EcodimProgress"("lessonId", "memberId");
CREATE TABLE IF NOT EXISTS "Certificate" (
  "id" TEXT NOT NULL, "code" TEXT NOT NULL, "recipientName" TEXT NOT NULL, "eventName" TEXT NOT NULL, "eventDate" TIMESTAMP(3) NOT NULL,
  "mention" TEXT, "memberId" TEXT, "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "issuedBy" TEXT NOT NULL, "revokedAt" TIMESTAMP(3),
  CONSTRAINT "Certificate_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "Certificate_code_key" ON "Certificate"("code");
CREATE INDEX IF NOT EXISTS "Certificate_eventName_idx" ON "Certificate"("eventName");
ALTER TABLE "DepartmentSubgroup" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EcodimLesson" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "EcodimProgress" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Certificate" ENABLE ROW LEVEL SECURITY;
SELECT count(*) AS tables FROM information_schema.tables WHERE table_name IN ('DepartmentSubgroup','EcodimLesson','EcodimProgress','Certificate');
