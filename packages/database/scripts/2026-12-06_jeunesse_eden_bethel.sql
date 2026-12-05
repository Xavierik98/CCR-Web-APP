-- Jeunesse : sous-groupes Eden (responsable Sidney) et Bethel (responsable
-- Samuel RAFALY, fiche créée car absente de la base). Idempotent.
DO $$
DECLARE jeunesse text; sidney text; samuel text;
BEGIN
  SELECT id INTO jeunesse FROM "Department" WHERE name ILIKE 'jeunesse%' LIMIT 1;
  SELECT id INTO sidney FROM "Member" WHERE "firstName" ILIKE 'sidney%' LIMIT 1;
  SELECT id INTO samuel FROM "Member" WHERE "firstName" ILIKE 'samuel%' AND "lastName" ILIKE 'rafaly%' LIMIT 1;
  IF samuel IS NULL THEN
    samuel := gen_random_uuid()::text;
    INSERT INTO "Member"(id, "firstName", "lastName", category, "membershipStatus", functions, notes, "createdAt", "updatedAt")
    VALUES (samuel, 'Samuel', 'RAFALY', 'MAN', 'ACTIVE', '{}', 'Responsable du groupe Bethel (Jeunesse). Fiche créée le 06/12/2026 : à compléter (téléphone, quartier).', now(), now());
  END IF;
  INSERT INTO "DepartmentSubgroup"(id, "departmentId", name, description, "leaderMemberId")
  VALUES (gen_random_uuid()::text, jeunesse, 'Eden', NULL, sidney), (gen_random_uuid()::text, jeunesse, 'Bethel', NULL, samuel)
  ON CONFLICT ("departmentId", name) DO UPDATE SET "leaderMemberId" = EXCLUDED."leaderMemberId";
  INSERT INTO "DepartmentMembership"(id, "memberId", "departmentId", role, "subgroupId")
  SELECT gen_random_uuid()::text, x.mid, jeunesse, 'Responsable ' || x.g, (SELECT id FROM "DepartmentSubgroup" WHERE "departmentId" = jeunesse AND name = x.g)
  FROM (VALUES (sidney, 'Eden'), (samuel, 'Bethel')) AS x(mid, g)
  WHERE x.mid IS NOT NULL
  ON CONFLICT ("memberId", "departmentId") DO UPDATE SET "subgroupId" = EXCLUDED."subgroupId", role = EXCLUDED.role;
END $$;
SELECT json_agg(t) FROM (SELECT s.name, m."firstName", m."lastName" FROM "DepartmentSubgroup" s LEFT JOIN "Member" m ON m.id = s."leaderMemberId") t;
