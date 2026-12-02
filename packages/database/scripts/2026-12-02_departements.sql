-- Réorganisation des départements, validée le 2 décembre 2026.
-- À exécuter une fois dans Supabase > SQL Editor ; peut être relancé sans effet
-- de bord. Tout se fait dans une transaction : en cas d'erreur, rien ne change.
--
-- Départements (où l'on sert) : Louange (Glad), Intercession,
-- Service d'ordre (dont l'Accueil), Communication et Média, Jeunesse (JCCR), Écodim, Social,
-- Finances (remplace Trésorerie). Partenariat et « Responsables des églises de
-- maison » sont retirés (ce dernier devient une fonction).
-- Fonctions (titre dans l'église) : Pasteur principal, Assistant pasteur,
-- Ancien, Diacre, Diaconesse, Responsable d'église de maison, Membre.
-- Les rôles de département rangés à tort dans les fonctions (Chantre,
-- Musicien, Moniteur Ecodim…) deviennent des rôles dans le bon département.

BEGIN;

CREATE OR REPLACE FUNCTION pg_temp.ccr_key(t text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT coalesce(array_to_string(ARRAY(
    SELECT w FROM unnest(regexp_split_to_array(trim(regexp_replace(
      translate(lower(coalesce(t, '')), 'àáâãäåçèéêëìíîïñòóôõöùúûüýÿ', 'aaaaaaceeeeiiiinooooouuuuyy'),
      '[^a-z0-9]+', ' ', 'g')), ' ')) AS w
    WHERE w <> '' AND w NOT IN ('ancien','maman','papa','respo','pasteur','pp','diaco','mme','mr','m','couple','les','frere','soeur','freere')
    ORDER BY w), ' '), '')
$$;

-- 1. Table du programme des départements (si le script du 29/11 n'a pas été passé).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'DepartmentEventType') THEN
    CREATE TYPE "DepartmentEventType" AS ENUM ('REHEARSAL', 'PRAYER', 'CLEANING', 'ANNOUNCEMENT', 'OTHER');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'DayOfWeek') THEN
    CREATE TYPE "DayOfWeek" AS ENUM ('MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "DepartmentEvent" (
  "id" TEXT NOT NULL,
  "departmentId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "type" "DepartmentEventType" NOT NULL DEFAULT 'OTHER',
  "dayOfWeek" "DayOfWeek" NOT NULL,
  "startTime" TEXT NOT NULL,
  "endTime" TEXT,
  "notifyLeads" BOOLEAN NOT NULL DEFAULT true,
  "notifyAllMembers" BOOLEAN NOT NULL DEFAULT false,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "DepartmentEvent_pkey" PRIMARY KEY ("id")
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'DepartmentEvent_departmentId_fkey') THEN
    ALTER TABLE "DepartmentEvent" ADD CONSTRAINT "DepartmentEvent_departmentId_fkey"
      FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

-- 2. Outils : trouver un département par nom (sans tenir compte des accents ni
-- de la casse), le créer, ou en fondre un dans un autre.
CREATE OR REPLACE FUNCTION pg_temp.ccr_dept_id(n text) RETURNS text LANGUAGE sql AS $$
  SELECT id FROM "Department" WHERE pg_temp.ccr_key(name) = pg_temp.ccr_key(n) ORDER BY id LIMIT 1
$$;

CREATE OR REPLACE FUNCTION pg_temp.ccr_ensure_dept(n text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE d text;
BEGIN
  d := pg_temp.ccr_dept_id(n);
  IF d IS NULL THEN
    INSERT INTO "Department"(id, name) VALUES (gen_random_uuid()::text, n) RETURNING id INTO d;
  ELSE
    UPDATE "Department" SET name = n WHERE id = d;
  END IF;
  RETURN d;
END $$;

-- Fond le département « src » dans « dst » (membres, besoins, dépenses,
-- groupes, programme), puis le supprime. Si « dst » n'existe pas encore,
-- « src » est simplement renommé.
CREATE OR REPLACE FUNCTION pg_temp.ccr_merge_dept(src text, dst text) RETURNS void LANGUAGE plpgsql AS $$
DECLARE s text; d text;
BEGIN
  s := pg_temp.ccr_dept_id(src);
  IF s IS NULL THEN RETURN; END IF;
  d := pg_temp.ccr_dept_id(dst);
  IF d IS NULL OR d = s THEN
    UPDATE "Department" SET name = dst WHERE id = s;
    RETURN;
  END IF;
  INSERT INTO "DepartmentMembership"(id, "memberId", "departmentId", role)
    SELECT gen_random_uuid()::text, "memberId", d, role FROM "DepartmentMembership" WHERE "departmentId" = s
    ON CONFLICT ("memberId", "departmentId") DO NOTHING;
  UPDATE "NeedsStatement" SET "departmentId" = d WHERE "departmentId" = s;
  UPDATE "Expense" SET "departmentId" = d WHERE "departmentId" = s;
  UPDATE "Group" SET "departmentId" = d WHERE "departmentId" = s;
  UPDATE "DepartmentEvent" SET "departmentId" = d WHERE "departmentId" = s;
  DELETE FROM "Department" WHERE id = s;
END $$;

-- 3. Noms définitifs (les anciens noms sont fondus dans les nouveaux).
SELECT pg_temp.ccr_merge_dept('Trésorerie', 'Finances');
SELECT pg_temp.ccr_merge_dept('JCCR', 'Jeunesse (JCCR)');
SELECT pg_temp.ccr_merge_dept('Jeunesse', 'Jeunesse (JCCR)');
SELECT pg_temp.ccr_merge_dept('Louange', 'Louange (Glad)');
SELECT pg_temp.ccr_merge_dept('Ecodim', 'Écodim');
SELECT pg_temp.ccr_merge_dept('Communication & Digital', 'Communication et Média');
SELECT pg_temp.ccr_merge_dept('Communication et Digital', 'Communication et Média');
SELECT pg_temp.ccr_merge_dept('Communication', 'Communication et Média');
SELECT pg_temp.ccr_merge_dept('Ordre', 'Service d''ordre');
SELECT pg_temp.ccr_merge_dept('Protocole', 'Service d''ordre');
SELECT pg_temp.ccr_merge_dept('Accueil', 'Service d''ordre');

SELECT pg_temp.ccr_ensure_dept(n) FROM unnest(ARRAY[
  'Louange (Glad)', 'Intercession', 'Service d''ordre', 'Communication et Média',
  'Jeunesse (JCCR)', 'Écodim', 'Social', 'Finances'
]) AS n;

-- 4. « Responsables des églises de maison » devient une fonction.
UPDATE "Member" m SET functions = array_append(m.functions, 'Responsable d''église de maison'), "updatedAt" = now()
FROM "DepartmentMembership" dm
WHERE dm."memberId" = m.id
  AND dm."departmentId" = pg_temp.ccr_dept_id('Responsables des églises de maison')
  AND NOT ('Responsable d''église de maison' = ANY(m.functions));

-- 5. Retrait des départements qui n'en sont pas, seulement s'ils n'ont aucun
-- état de besoin (qui serait supprimé avec eux).
DO $$
DECLARE n text; d text;
BEGIN
  FOREACH n IN ARRAY ARRAY['Responsables des églises de maison', 'Partenariat'] LOOP
    d := pg_temp.ccr_dept_id(n);
    IF d IS NULL THEN CONTINUE; END IF;
    IF EXISTS (SELECT 1 FROM "NeedsStatement" WHERE "departmentId" = d) THEN
      RAISE NOTICE 'Département « % » conservé : il a des états de besoin.', n;
    ELSE
      UPDATE "Expense" SET "departmentId" = NULL WHERE "departmentId" = d;
      DELETE FROM "Department" WHERE id = d;
    END IF;
  END LOOP;
END $$;

-- 6. Rôles de département rangés à tort dans les fonctions.
DROP TABLE IF EXISTS pg_temp.ccr_fn_map;
CREATE TEMP TABLE ccr_fn_map(fn text, dept text, role text);
INSERT INTO ccr_fn_map VALUES
  ('Chantre (Glad)', 'Louange (Glad)', 'Chantre'),
  ('Responsable des chantres (Glad)', 'Louange (Glad)', 'Responsable'),
  ('Musicien', 'Louange (Glad)', 'Musicien'),
  ('Intercesseur', 'Intercession', 'Membre'),
  ('Protocole', 'Service d''ordre', 'Accueil'),
  ('Accueil', 'Service d''ordre', 'Accueil'),
  ('Moniteur Ecodim', 'Écodim', 'Moniteur'),
  ('Responsable de la jeunesse', 'Jeunesse (JCCR)', 'Responsable'),
  ('Responsable de la trésorerie', 'Finances', 'Responsable');

INSERT INTO "DepartmentMembership"(id, "memberId", "departmentId", role)
SELECT gen_random_uuid()::text, m.id, pg_temp.ccr_dept_id(f.dept), f.role
FROM "Member" m JOIN ccr_fn_map f ON f.fn = ANY(m.functions)
ON CONFLICT ("memberId", "departmentId") DO UPDATE
  SET role = CASE WHEN excluded.role = 'Responsable' THEN 'Responsable' ELSE coalesce("DepartmentMembership".role, excluded.role) END;

UPDATE "Member" SET functions = ARRAY(SELECT x FROM unnest(functions) x WHERE x NOT IN (SELECT fn FROM ccr_fn_map)), "updatedAt" = now()
WHERE functions && ARRAY(SELECT fn FROM ccr_fn_map);

-- 7. Responsables et équipes connus.
DROP TABLE IF EXISTS pg_temp.ccr_team;
CREATE TEMP TABLE ccr_team(person text, dept text, role text);
INSERT INTO ccr_team VALUES
  ('Eliel KOUASSI', 'Louange (Glad)', 'Responsable'),
  ('Hervéline', 'Louange (Glad)', 'Chantre'),
  ('Hervéline KOUMB', 'Louange (Glad)', 'Chantre'),
  ('Espoire', 'Louange (Glad)', 'Chantre'),
  ('RICHY', 'Louange (Glad)', 'Chantre'),
  ('RICHY AYAS', 'Louange (Glad)', 'Chantre'),
  ('Matsiona Rhonel', 'Louange (Glad)', 'Chantre'),
  ('Samue', 'Louange (Glad)', 'Chantre'),
  ('Divin BOBOZE', 'Service d''ordre', 'Responsable'),
  ('Arsène KIFILA', 'Communication et Média', 'Membre'),
  ('Ismael BASSOLE', 'Communication et Média', 'Membre'),
  ('Paul IKONDO ELENGA', 'Communication et Média', 'Membre'),
  ('Jude NDJINGA', 'Jeunesse (JCCR)', 'Responsable'),
  ('Marie-Paule NEKALO', 'Finances', 'Responsable');

-- Seulement quand le nom désigne une seule personne.
INSERT INTO "DepartmentMembership"(id, "memberId", "departmentId", role)
SELECT gen_random_uuid()::text, m.id, pg_temp.ccr_dept_id(t.dept), t.role
FROM ccr_team t
JOIN "Member" m ON pg_temp.ccr_key(m."firstName" || ' ' || m."lastName") = pg_temp.ccr_key(t.person)
WHERE (SELECT count(*) FROM "Member" x WHERE pg_temp.ccr_key(x."firstName" || ' ' || x."lastName") = pg_temp.ccr_key(t.person)) = 1
ON CONFLICT ("memberId", "departmentId") DO UPDATE SET role = excluded.role;

-- Écodim : Marie France responsable, enfants actifs rattachés.
INSERT INTO "DepartmentMembership"(id, "memberId", "departmentId", role)
SELECT gen_random_uuid()::text, m.id, pg_temp.ccr_dept_id('Écodim'), 'Responsable'
FROM "Member" m WHERE m.id = '4d52cad2-020a-47a7-bbb1-31e02d760ea2'
ON CONFLICT ("memberId", "departmentId") DO UPDATE SET role = 'Responsable';

INSERT INTO "DepartmentMembership"(id, "memberId", "departmentId", role)
SELECT gen_random_uuid()::text, m.id, pg_temp.ccr_dept_id('Écodim'), 'Enfant'
FROM "Member" m WHERE m.category = 'CHILD' AND m."membershipStatus" = 'ACTIVE'
ON CONFLICT ("memberId", "departmentId") DO NOTHING;

-- 8. Programme récurrent (ajouté seulement s'il n'existe pas déjà).
INSERT INTO "DepartmentEvent"(id, "departmentId", title, description, type, "dayOfWeek", "startTime", "endTime", "updatedAt")
SELECT gen_random_uuid()::text, pg_temp.ccr_dept_id(v.dept), v.title, v.descr, v.type::"DepartmentEventType", v.day::"DayOfWeek", v.debut, v.fin, now()
FROM (VALUES
  ('Louange (Glad)', 'Répétition', 'Tous les chantres et musiciens.', 'REHEARSAL', 'SATURDAY', '14:30', '18:30'),
  ('Louange (Glad)', 'Prière de Glad', 'En ligne, lien envoyé sur le groupe.', 'PRAYER', 'THURSDAY', '19:00', NULL),
  ('Louange (Glad)', 'Culte du dimanche', 'Chantres présents, lead désigné par Eliel.', 'OTHER', 'SUNDAY', '10:30', '13:30'),
  ('Louange (Glad)', 'Culte du mardi', 'Chantres présents, lead désigné par Eliel.', 'OTHER', 'TUESDAY', '19:30', '21:30'),
  ('Louange (Glad)', 'Culte du vendredi', 'Chantres présents, lead désigné par Eliel.', 'OTHER', 'FRIDAY', '19:30', '21:30'),
  ('Service d''ordre', 'Nettoyage de l''église', 'Balais, détergents et produits à prévoir.', 'CLEANING', 'SATURDAY', '09:00', '12:00')
) AS v(dept, title, descr, type, day, debut, fin)
WHERE NOT EXISTS (
  SELECT 1 FROM "DepartmentEvent" e
  WHERE e."departmentId" = pg_temp.ccr_dept_id(v.dept) AND e.title = v.title AND e."dayOfWeek" = v.day::"DayOfWeek"
);

-- Contrôle : départements et effectifs après la mise à jour.
DROP TABLE IF EXISTS pg_temp.ccr_fn_map;
DROP TABLE IF EXISTS pg_temp.ccr_team;

SELECT d.name AS departement,
       count(dm.id) AS membres,
       string_agg(CASE WHEN dm.role = 'Responsable' THEN m."firstName" || ' ' || m."lastName" END, ', ') AS responsables
FROM "Department" d
LEFT JOIN "DepartmentMembership" dm ON dm."departmentId" = d.id
LEFT JOIN "Member" m ON m.id = dm."memberId"
GROUP BY d.name ORDER BY d.name;

COMMIT;
