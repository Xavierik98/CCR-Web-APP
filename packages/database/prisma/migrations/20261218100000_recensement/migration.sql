-- Recensement : adresse, situation matrimoniale, appartenance et service.
CREATE TYPE "MaritalStatus" AS ENUM ('SINGLE', 'MARRIED');

ALTER TABLE "Member" ADD COLUMN "address" TEXT, ADD COLUMN "maritalStatus" "MaritalStatus";
ALTER TABLE "MemberSubmission" ADD COLUMN "address" TEXT, ADD COLUMN "maritalStatus" "MaritalStatus";
ALTER TABLE "DepartmentMembership" ADD COLUMN "belongs" BOOLEAN NOT NULL DEFAULT false, ADD COLUMN "serves" BOOLEAN NOT NULL DEFAULT true;

-- Jeunesse et Écodim : on y appartient ; les simples membres et les enfants n'y servent pas.
UPDATE "DepartmentMembership" dm SET "belongs" = true
FROM "Department" d
WHERE d.id = dm."departmentId" AND (d.name ILIKE '%jeunesse%' OR (d.name ILIKE '%codim%' AND dm.role ILIKE 'enfant'));
UPDATE "DepartmentMembership" dm SET "serves" = false
FROM "Department" d
WHERE d.id = dm."departmentId" AND ((d.name ILIKE '%jeunesse%' AND (dm.role IS NULL OR dm.role ILIKE 'membre')) OR dm.role ILIKE 'enfant');

-- Vocabulaire associatif.
UPDATE "Member" SET "functions" = array_replace("functions", 'Responsable d''église de maison', 'Responsable de rassemblement de maison');
UPDATE "MemberSubmission" SET "functions" = array_replace("functions", 'Responsable d''église de maison', 'Responsable de rassemblement de maison');
