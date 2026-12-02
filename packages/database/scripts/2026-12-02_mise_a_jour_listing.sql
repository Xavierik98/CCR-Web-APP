-- Mise à jour du 2 décembre 2026, d'après « LISTING DE PRESENCE JANVIER 2026 »
-- (version du 29/11). À exécuter une fois dans Supabase > SQL Editor.
-- Tout se fait dans une transaction : en cas d'erreur, rien n'est modifié.
--
-- 1. Fusionne les doublons : une fiche SANS catégorie dont le nom correspond
--    à UNE seule fiche classée (Homme/Femme/Enfant) y est rattachée, avec ses
--    présences, départements, engagements et demandes. Deux fiches déjà
--    classées ne sont jamais fusionnées (ex. Nikita homme et Nikita femme).
-- 2. Donne leur catégorie aux fiches restées sans catégorie, d'après l'Excel.
-- 3. Ajoute les nouvelles personnes de l'Excel (Patkeli, Frère Charmel, Rio,
--    Monique, Deborah) et Clarisse.
-- 4. Passe en « parti(e) » les départs de l'année (Rolles, Emma, Sublime
--    DZASSOUKA) : ils ne comptent plus parmi les absents.
-- 5. Active le pointage « présent en ligne » (sans effet s'il l'est déjà).

BEGIN;

ALTER TYPE "CheckInMethod" ADD VALUE IF NOT EXISTS 'ONLINE';

CREATE OR REPLACE FUNCTION pg_temp.ccr_key(t text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT coalesce(array_to_string(ARRAY(
    SELECT w FROM unnest(regexp_split_to_array(trim(regexp_replace(
      translate(lower(coalesce(t, '')), 'àáâãäåçèéêëìíîïñòóôõöùúûüýÿ', 'aaaaaaceeeeiiiinooooouuuuyy'),
      '[^a-z0-9]+', ' ', 'g')), ' ')) AS w
    WHERE w <> '' AND w NOT IN ('ancien','maman','papa','respo','pasteur','pp','diaco','mme','mr','m','couple','les','frere','soeur','freere')
    ORDER BY w), ' '), '')
$$;

CREATE TEMP TABLE excel_cat(key text PRIMARY KEY, category "MemberCategory") ON COMMIT DROP;
INSERT INTO excel_cat VALUES
  ('06 242 5619 812 likibi nali', 'WOMAN'),
  ('2 fortune', 'MAN'),
  ('21', 'WOMAN'),
  ('3 bodo', 'CHILD'),
  ('a demande prenom', 'WOMAN'),
  ('abelogo samuel', 'MAN'),
  ('ahyi fabrice yves', 'MAN'),
  ('aime balossa', 'MAN'),
  ('aime ngoma patricia', 'WOMAN'),
  ('albine koubatila', 'WOMAN'),
  ('anais', 'WOMAN'),
  ('anatolie', 'MAN'),
  ('anderson', 'CHILD'),
  ('andre christ', 'MAN'),
  ('andreanine', 'WOMAN'),
  ('apotre gael', 'MAN'),
  ('apotre grec reyes', 'MAN'),
  ('armel massamba', 'MAN'),
  ('armel rabat', 'MAN'),
  ('arnold ngondzia', 'MAN'),
  ('arsene kifila', 'MAN'),
  ('assetou', 'WOMAN'),
  ('atiegue daniella', 'WOMAN'),
  ('aureol', 'MAN'),
  ('auriol mavoungou', 'MAN'),
  ('avec ben edi venu', 'MAN'),
  ('avec le venue', 'WOMAN'),
  ('aziz josue', 'MAN'),
  ('bassole ismael', 'MAN'),
  ('benediction bodo', 'CHILD'),
  ('beraka nekalo', 'CHILD'),
  ('bi gon juldas kom', 'MAN'),
  ('bitemo christ', 'WOMAN'),
  ('boboze divin', 'MAN'),
  ('bodo clement', 'MAN'),
  ('bodo marie noelle', 'WOMAN'),
  ('bodo tresor', 'CHILD'),
  ('bopili dieudonne sept', 'MAN'),
  ('brunelle coralie', 'WOMAN'),
  ('cedrick nekalo', 'MAN'),
  ('celeste hulda meyong oyeh', 'WOMAN'),
  ('charmel', 'MAN'),
  ('christelle', 'WOMAN'),
  ('clara ibovy', 'WOMAN'),
  ('clarisse', 'WOMAN'),
  ('colombe', 'CHILD'),
  ('danie rabat', 'WOMAN'),
  ('danielle', 'WOMAN'),
  ('david massamba', 'CHILD'),
  ('de lucresse', 'WOMAN'),
  ('de nrice pardieu', 'MAN'),
  ('deborah', 'WOMAN'),
  ('desir', 'MAN'),
  ('diassoukama fortune', 'MAN'),
  ('djinga jude', 'MAN'),
  ('djinga michelle', 'WOMAN'),
  ('donny rabat', 'MAN'),
  ('dorcia', 'WOMAN'),
  ('du femme patou', 'WOMAN'),
  ('ebenezer nekalo', 'CHILD'),
  ('eden koubatila', 'CHILD'),
  ('edi njeutcha romuald', 'MAN'),
  ('edouard tibo', 'MAN'),
  ('eliel kouassi michel', 'MAN'),
  ('eliel nekalo', 'CHILD'),
  ('eliote', 'WOMAN'),
  ('emeraude', 'CHILD'),
  ('emma', 'WOMAN'),
  ('emmanuel franck', 'MAN'),
  ('emmanuelle gloire', 'WOMAN'),
  ('emmanuelle grace', 'WOMAN'),
  ('espoire', 'WOMAN'),
  ('esteban patou', 'CHILD'),
  ('esther', 'CHILD'),
  ('eticault', 'WOMAN'),
  ('eticault sidney', 'MAN'),
  ('eva koumbi', 'WOMAN'),
  ('evans', 'MAN'),
  ('exauce rabat', 'MAN'),
  ('fanny', 'WOMAN'),
  ('ferdinand', 'MAN'),
  ('flora mieu', 'WOMAN'),
  ('floriane', 'CHILD'),
  ('france marie', 'WOMAN'),
  ('francois', 'MAN'),
  ('franklin', 'MAN'),
  ('franz ndokayo', 'MAN'),
  ('fredo koitan', 'MAN'),
  ('gabie', 'WOMAN'),
  ('gedeon', 'CHILD'),
  ('ghis ngouaka', 'MAN'),
  ('gilblas tchounand', 'MAN'),
  ('gilson', 'MAN'),
  ('gloire', 'MAN'),
  ('gloria tchounand', 'CHILD'),
  ('guessan josue n', 'MAN'),
  ('herveline', 'WOMAN'),
  ('hili simbeya yannick', 'MAN'),
  ('ilboudo samuel', 'MAN'),
  ('israel', 'MAN'),
  ('jessica', 'WOMAN'),
  ('john', 'MAN'),
  ('jordan', 'MAN'),
  ('josue', 'MAN'),
  ('jr massamba', 'CHILD'),
  ('jussy', 'WOMAN'),
  ('juste', 'MAN'),
  ('kerene', 'CHILD'),
  ('keurllie', 'CHILD'),
  ('kifila stephanie', 'WOMAN'),
  ('kifila win', 'CHILD'),
  ('koti raphael', 'MAN'),
  ('kouadia mariette', 'WOMAN'),
  ('koubatila louange', 'CHILD'),
  ('koubatila thibault', 'MAN'),
  ('kurtiss viawa', 'MAN'),
  ('lafleur valerie', 'WOMAN'),
  ('leane', 'WOMAN'),
  ('louange', 'WOMAN'),
  ('luca', 'CHILD'),
  ('lucresse', 'WOMAN'),
  ('marie nekalo paule', 'WOMAN'),
  ('mariette s ur', 'WOMAN'),
  ('marti', 'CHILD'),
  ('martine', 'WOMAN'),
  ('marva', 'WOMAN'),
  ('massamba michael', 'CHILD'),
  ('matsiona rhonel', 'MAN'),
  ('mazikou rech', 'MAN'),
  ('meedh', 'CHILD'),
  ('melanie raissa', 'WOMAN'),
  ('melina', 'WOMAN'),
  ('michelle', 'WOMAN'),
  ('mircia', 'WOMAN'),
  ('monique', 'WOMAN'),
  ('ngoma patou ray', 'MAN'),
  ('ngoma patou sophia', 'CHILD'),
  ('nicia', 'WOMAN'),
  ('nick', 'MAN'),
  ('nina', 'WOMAN'),
  ('odette', 'WOMAN'),
  ('omthega', 'MAN'),
  ('oreole', 'WOMAN'),
  ('orly', 'MAN'),
  ('orthega', 'WOMAN'),
  ('patkeli', 'MAN'),
  ('paul', 'MAN'),
  ('pauline', 'WOMAN'),
  ('pierre', 'MAN'),
  ('pn prince', 'MAN'),
  ('prophete reyes', 'WOMAN'),
  ('prudence', 'WOMAN'),
  ('renaelle', 'WOMAN'),
  ('rhonel', 'MAN'),
  ('richy', 'MAN'),
  ('rio', 'MAN'),
  ('rosine', 'WOMAN'),
  ('ryma', 'WOMAN'),
  ('sarra', 'WOMAN'),
  ('shekina', 'WOMAN'),
  ('spero', 'MAN'),
  ('stephanie', 'WOMAN'),
  ('sysley', 'MAN'),
  ('tchad', 'MAN'),
  ('vainqueur', 'MAN'),
  ('vanessa', 'WOMAN'),
  ('victoire', 'CHILD'),
  ('virginie', 'WOMAN'),
  ('yannick', 'MAN');

-- 1. Doublons à fusionner (ancienne fiche -> fiche conservée).
CREATE TEMP TABLE ccr_merge(old_id text PRIMARY KEY, keep_id text) ON COMMIT DROP;
WITH k AS (
  SELECT id, category, pg_temp.ccr_key("firstName" || ' ' || "lastName") AS key FROM "Member"
), g AS (
  SELECT key, min(id) FILTER (WHERE category IS NOT NULL) AS keep_id
  FROM k WHERE key <> ''
  GROUP BY key
  HAVING count(*) > 1 AND count(*) FILTER (WHERE category IS NOT NULL) = 1
)
INSERT INTO ccr_merge
SELECT k.id, g.keep_id FROM k JOIN g USING (key) WHERE k.category IS NULL;

-- Doublons repérés à la main (chantres ajoutés le 29/11 avec un nom différent).
INSERT INTO ccr_merge
SELECT o.id, c.id
FROM (VALUES ('herveline koumb', 'herveline'), ('ayas richy', 'richy')) AS v(old_key, keep_key)
JOIN LATERAL (SELECT id FROM "Member" WHERE pg_temp.ccr_key("firstName" || ' ' || "lastName") = v.old_key) o ON true
JOIN LATERAL (SELECT id FROM "Member" WHERE pg_temp.ccr_key("firstName" || ' ' || "lastName") = v.keep_key) c ON true
WHERE (SELECT count(*) FROM "Member" WHERE pg_temp.ccr_key("firstName" || ' ' || "lastName") = v.old_key) = 1
  AND (SELECT count(*) FROM "Member" WHERE pg_temp.ccr_key("firstName" || ' ' || "lastName") = v.keep_key) = 1
ON CONFLICT (old_id) DO NOTHING;

SELECT o."firstName" || ' ' || o."lastName" AS fusionne, c."firstName" || ' ' || c."lastName" AS dans
FROM ccr_merge m JOIN "Member" o ON o.id = m.old_id JOIN "Member" c ON c.id = m.keep_id;

DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM ccr_merge LOOP
    UPDATE "Attendance" a SET "memberId" = r.keep_id
      WHERE a."memberId" = r.old_id
        AND NOT EXISTS (SELECT 1 FROM "Attendance" b WHERE b."memberId" = r.keep_id AND b."eventId" = a."eventId");
    UPDATE "DepartmentMembership" d SET role = coalesce(d.role, o.role)
      FROM "DepartmentMembership" o
      WHERE d."memberId" = r.keep_id AND o."memberId" = r.old_id AND o."departmentId" = d."departmentId";
    UPDATE "DepartmentMembership" a SET "memberId" = r.keep_id
      WHERE a."memberId" = r.old_id
        AND NOT EXISTS (SELECT 1 FROM "DepartmentMembership" b WHERE b."memberId" = r.keep_id AND b."departmentId" = a."departmentId");
    UPDATE "Pledge" SET "memberId" = r.keep_id WHERE "memberId" = r.old_id;
    UPDATE "MemberSubmission" SET "memberId" = r.keep_id WHERE "memberId" = r.old_id;
    UPDATE "StockMovement" SET "beneficiaryMemberId" = r.keep_id WHERE "beneficiaryMemberId" = r.old_id;
    UPDATE "SupportRequest" SET "memberId" = r.keep_id WHERE "memberId" = r.old_id;
    UPDATE "HouseChurch" SET "leaderId" = r.keep_id WHERE "leaderId" = r.old_id;
    IF NOT EXISTS (SELECT 1 FROM "Group" WHERE "leaderMemberId" = r.keep_id) THEN
      UPDATE "Group" SET "leaderMemberId" = r.keep_id WHERE "leaderMemberId" = r.old_id;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM "SocialSupportRecord" WHERE "memberId" = r.keep_id) THEN
      UPDATE "SocialSupportRecord" SET "memberId" = r.keep_id WHERE "memberId" = r.old_id;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM "User" WHERE "memberId" = r.keep_id) THEN
      UPDATE "User" SET "memberId" = r.keep_id WHERE "memberId" = r.old_id;
    END IF;
    -- La fiche conservée récupère ce qui lui manquait.
    UPDATE "Member" c SET
      "lastName"     = CASE WHEN c."lastName" = '' THEN o."lastName" ELSE c."lastName" END,
      phone          = coalesce(c.phone, o.phone),
      email          = coalesce(c.email, o.email),
      title          = coalesce(c.title, o.title),
      neighborhood   = coalesce(c.neighborhood, o.neighborhood),
      "birthDate"    = coalesce(c."birthDate", o."birthDate"),
      "professionalStatus" = coalesce(c."professionalStatus", o."professionalStatus"),
      functions      = ARRAY(SELECT DISTINCT unnest(c.functions || o.functions)),
      "updatedAt"    = now()
    FROM "Member" o
    WHERE c.id = r.keep_id AND o.id = r.old_id;
    DELETE FROM "Member" WHERE id = r.old_id;
  END LOOP;
END $$;

-- 2. Catégorie manquante, d'après l'Excel (seulement si le nom est unique).
WITH k AS (
  SELECT id, pg_temp.ccr_key("firstName" || ' ' || "lastName") AS key FROM "Member" WHERE category IS NULL
)
UPDATE "Member" m SET category = e.category, "updatedAt" = now()
FROM k JOIN excel_cat e USING (key)
WHERE m.id = k.id
  AND (SELECT count(*) FROM k k2 WHERE k2.key = k.key) = 1;

-- 3. Nouvelles personnes.
INSERT INTO "Member" (id, "firstName", "lastName", category, "membershipStatus", functions, "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, v.first, '', v.cat::"MemberCategory", 'ACTIVE', '{}', now(), now()
FROM (VALUES ('Patkeli', 'MAN'), ('Charmel', 'MAN'), ('Rio', 'MAN'),
             ('Monique', 'WOMAN'), ('Deborah', 'WOMAN'), ('Clarisse', 'WOMAN')) AS v(first, cat)
WHERE NOT EXISTS (
  SELECT 1 FROM "Member" m WHERE pg_temp.ccr_key(m."firstName" || ' ' || m."lastName") = pg_temp.ccr_key(v.first)
);

-- 4. Départs de l'année.
UPDATE "Member" m SET "membershipStatus" = 'DEPARTED', "departedAt" = coalesce(m."departedAt", now()),
  "departureReason" = coalesce(m."departureReason", v.reason), "updatedAt" = now()
FROM (VALUES ('rolles', 'Retour au pays'), ('emma', 'Retour au pays'), ('dzassouka sublime', 'Retrait personnel')) AS v(key, reason)
WHERE pg_temp.ccr_key(m."firstName" || ' ' || m."lastName") = v.key
  AND (SELECT count(*) FROM "Member" x WHERE pg_temp.ccr_key(x."firstName" || ' ' || x."lastName") = v.key) = 1;

-- Contrôle : fiches actives encore sans catégorie (à classer dans l'intranet).
SELECT "firstName", "lastName" FROM "Member" WHERE category IS NULL AND "membershipStatus" = 'ACTIVE' ORDER BY 1;

COMMIT;
