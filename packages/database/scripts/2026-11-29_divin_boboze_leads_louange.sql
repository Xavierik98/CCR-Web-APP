-- Migration 2026-11-29 : Ajout de Divin BOBOZE, leads Louange, Communication
-- 1. Créer Divin BOBOZE et l'assigner à Service d'ordre
-- 2. Ajouter les chantres (leads) du département Louange
-- 3. Ajouter Communication & Digital (Arsène, Ismaël, Paul)

-- 1. Divin BOBOZE - Service d'ordre
INSERT INTO "Member" ("id", "firstName", "lastName", "phone", "email", "title", "functions", "createdAt", "updatedAt")
VALUES (
  gen_random_uuid()::text,
  'Divin',
  'BOBOZE',
  '+212 613-907338',
  NULL,
  'Responsable',
  ARRAY['Responsable du Service d''ordre'],
  NOW(),
  NOW()
) ON CONFLICT DO NOTHING;

INSERT INTO "DepartmentMembership" ("id", "memberId", "departmentId", "role")
SELECT gen_random_uuid()::text, m.id, d.id, 'Responsable'
FROM "Member" m, "Department" d
WHERE m."firstName" = 'Divin' AND m."lastName" = 'BOBOZE' AND d.name = 'Service d''ordre'
ON CONFLICT ("memberId", "departmentId") DO UPDATE SET role = 'Responsable';

-- 2. Chantres/Leads Louange (assignés par Eliel KOUASSI)
-- IDs à récupérer depuis la base de données (chercher par firstName/lastName)
INSERT INTO "Member" ("id", "firstName", "lastName", "phone", "email", "title", "functions", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, v.firstName, v.lastName, NULL, NULL, NULL, ARRAY['Chantre (Glad)'], NOW(), NOW()
FROM (VALUES
  ('Herveline', 'KOUMB'),
  ('Espoire', ''),
  ('Richy', 'AYAS'),
  ('Rhonel', 'MATSIONA'),
  ('Samue', '')
) AS v(firstName, lastName)
WHERE NOT EXISTS (SELECT 1 FROM "Member" m WHERE m."firstName" = v.firstName AND (v.lastName = '' OR m."lastName" = v.lastName))
ON CONFLICT DO NOTHING;

-- Assigner les chantres au département Louange
INSERT INTO "DepartmentMembership" ("id", "memberId", "departmentId", "role")
SELECT gen_random_uuid()::text, m.id, d.id, 'Chantre'
FROM "Member" m, "Department" d
WHERE m.functions && ARRAY['Chantre (Glad)'] AND d.name = 'Louange'
ON CONFLICT ("memberId", "departmentId") DO UPDATE SET role = 'Chantre';

-- 3. Communication & Digital
-- Arsène KIFILA (AP) - déjà en base, lui ajouter Communication
UPDATE "DepartmentMembership" SET role = 'Responsable'
WHERE "memberId" = (SELECT id FROM "Member" WHERE "firstName" = 'Arsène' AND "lastName" = 'KIFILA')
  AND "departmentId" = (SELECT id FROM "Department" WHERE name = 'Communication & Digital')
  AND role IS NULL;

-- Ismaël BASSOLE - à créer s'il n'existe pas
INSERT INTO "Member" ("id", "firstName", "lastName", "phone", "email", "title", "functions", "createdAt", "updatedAt")
VALUES (
  gen_random_uuid()::text,
  'Ismaël',
  'BASSOLE',
  NULL,
  NULL,
  NULL,
  ARRAY['Équipe Communication'],
  NOW(),
  NOW()
) ON CONFLICT DO NOTHING;

INSERT INTO "DepartmentMembership" ("id", "memberId", "departmentId", "role")
SELECT gen_random_uuid()::text, m.id, d.id, 'Responsable Media'
FROM "Member" m, "Department" d
WHERE m."firstName" = 'Ismaël' AND m."lastName" = 'BASSOLE' AND d.name = 'Communication & Digital'
ON CONFLICT ("memberId", "departmentId") DO UPDATE SET role = 'Responsable Media';

-- Paul IKONDO ELENGA (super admin) - ajouter à Communication (contributeur)
INSERT INTO "Member" ("id", "firstName", "lastName", "phone", "email", "title", "functions", "createdAt", "updatedAt")
VALUES (
  gen_random_uuid()::text,
  'Paul',
  'IKONDO ELENGA',
  NULL,
  NULL, -- e-mail renseigné dans l'intranet, jamais dans le dépôt
  NULL,
  ARRAY['Super Admin', 'Communication'],
  NOW(),
  NOW()
) ON CONFLICT DO NOTHING;

INSERT INTO "DepartmentMembership" ("id", "memberId", "departmentId", "role")
SELECT gen_random_uuid()::text, m.id, d.id, 'Contributeur'
FROM "Member" m, "Department" d
WHERE m."firstName" = 'Paul' AND m."lastName" = 'IKONDO ELENGA' AND d.name = 'Communication & Digital'
ON CONFLICT ("memberId", "departmentId") DO UPDATE SET role = 'Contributeur';

-- Créer User pour Paul (super admin)
INSERT INTO "User" ("id", "email", "role", "createdAt")
SELECT gen_random_uuid()::text, m.email, 'SUPER_ADMIN', NOW()
FROM "Member" m
WHERE m."firstName" = 'Paul' AND m."lastName" = 'IKONDO ELENGA'
  AND NOT EXISTS (SELECT 1 FROM "User" u WHERE u.email = m.email)
ON CONFLICT DO NOTHING;
