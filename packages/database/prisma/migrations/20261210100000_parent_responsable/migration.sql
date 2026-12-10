-- Enfants : pas de téléphone ni d'e-mail propres, mais un parent responsable
-- (membre de l'église, ou nom et téléphone s'il n'est pas membre).
ALTER TABLE "Member" ADD COLUMN "guardianId" TEXT;
ALTER TABLE "Member" ADD COLUMN "guardianName" TEXT;
ALTER TABLE "Member" ADD COLUMN "guardianPhone" TEXT;
ALTER TABLE "Member" ADD CONSTRAINT "Member_guardianId_fkey" FOREIGN KEY ("guardianId") REFERENCES "Member"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "Member_guardianId_idx" ON "Member"("guardianId");
ALTER TABLE "MemberSubmission" ADD COLUMN "guardianName" TEXT;
