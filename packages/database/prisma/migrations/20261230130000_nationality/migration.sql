-- Nationalité : vrai champ (jusqu'ici écrite dans le message de la fiche).
ALTER TABLE "Member" ADD COLUMN IF NOT EXISTS "nationality" TEXT;
ALTER TABLE "MemberSubmission" ADD COLUMN IF NOT EXISTS "nationality" TEXT;
CREATE INDEX IF NOT EXISTS "Member_nationality_idx" ON "Member"("nationality");

-- Reprise des nationalités déjà écrites dans les fiches et les notes.
UPDATE "MemberSubmission" SET "nationality" = btrim(substring("message" from 'Nationalité : ([^\n]+)'))
  WHERE "nationality" IS NULL AND "message" LIKE '%Nationalité : %';
UPDATE "Member" m SET "nationality" = s."nationality"
  FROM "MemberSubmission" s
  WHERE s."memberId" = m."id" AND m."nationality" IS NULL AND s."nationality" IS NOT NULL;
UPDATE "Member" SET "nationality" = btrim(substring("notes" from 'Nationalité : ([^\n]+)'))
  WHERE "nationality" IS NULL AND "notes" LIKE '%Nationalité : %';
