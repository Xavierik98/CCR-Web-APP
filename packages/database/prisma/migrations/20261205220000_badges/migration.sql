-- Badges par département et attribution des pointages au protocole.
ALTER TABLE "Member" ADD COLUMN IF NOT EXISTS "photoUrl" TEXT;
ALTER TABLE "DepartmentMembership" ADD COLUMN IF NOT EXISTS "badgeNumber" INTEGER;
ALTER TABLE "Attendance" ADD COLUMN IF NOT EXISTS "viaMemberId" TEXT;
CREATE INDEX IF NOT EXISTS "Attendance_viaMemberId_idx" ON "Attendance"("viaMemberId");
SELECT count(*) AS colonnes FROM information_schema.columns WHERE (table_name, column_name) IN (('Member','photoUrl'),('DepartmentMembership','badgeNumber'),('Attendance','viaMemberId'));
