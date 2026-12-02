import { createHash, timingSafeEqual } from "node:crypto";
import { prisma } from "@ccr/database";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

// Exécution unique du script packages/database/scripts/2026-12-02_mise_a_jour_listing.sql
// sur la base de production (le build n'applique aucun script). Protégé par une
// clé dont seule l'empreinte est ici ; route à retirer une fois exécutée.
const KEY_SHA256 = "b346fc3ff19fc6b4c1732cf15028a4315d60115e695a1a7023792925ed5ae912";

const STEPS: { kind: "exec" | "query"; sql: string }[] = [
  {
    "kind": "exec",
    "sql": "ALTER TYPE \"CheckInMethod\" ADD VALUE IF NOT EXISTS 'ONLINE'"
  },
  {
    "kind": "exec",
    "sql": "CREATE OR REPLACE FUNCTION pg_temp.ccr_key(t text) RETURNS text LANGUAGE sql IMMUTABLE AS $$\n  SELECT coalesce(array_to_string(ARRAY(\n    SELECT w FROM unnest(regexp_split_to_array(trim(regexp_replace(\n      translate(lower(coalesce(t, '')), 'àáâãäåçèéêëìíîïñòóôõöùúûüýÿ', 'aaaaaaceeeeiiiinooooouuuuyy'),\n      '[^a-z0-9]+', ' ', 'g')), ' ')) AS w\n    WHERE w <> '' AND w NOT IN ('ancien','maman','papa','respo','pasteur','pp','diaco','mme','mr','m','couple','les','frere','soeur','freere')\n    ORDER BY w), ' '), '')\n$$"
  },
  {
    "kind": "exec",
    "sql": "CREATE TEMP TABLE excel_cat(key text PRIMARY KEY, category \"MemberCategory\") ON COMMIT DROP"
  },
  {
    "kind": "exec",
    "sql": "INSERT INTO excel_cat VALUES\n  ('06 242 5619 812 likibi nali', 'WOMAN'),\n  ('2 fortune', 'MAN'),\n  ('21', 'WOMAN'),\n  ('3 bodo', 'CHILD'),\n  ('a demande prenom', 'WOMAN'),\n  ('abelogo samuel', 'MAN'),\n  ('ahyi fabrice yves', 'MAN'),\n  ('aime balossa', 'MAN'),\n  ('aime ngoma patricia', 'WOMAN'),\n  ('albine koubatila', 'WOMAN'),\n  ('anais', 'WOMAN'),\n  ('anatolie', 'MAN'),\n  ('anderson', 'CHILD'),\n  ('andre christ', 'MAN'),\n  ('andreanine', 'WOMAN'),\n  ('apotre gael', 'MAN'),\n  ('apotre grec reyes', 'MAN'),\n  ('armel massamba', 'MAN'),\n  ('armel rabat', 'MAN'),\n  ('arnold ngondzia', 'MAN'),\n  ('arsene kifila', 'MAN'),\n  ('assetou', 'WOMAN'),\n  ('atiegue daniella', 'WOMAN'),\n  ('aureol', 'MAN'),\n  ('auriol mavoungou', 'MAN'),\n  ('avec ben edi venu', 'MAN'),\n  ('avec le venue', 'WOMAN'),\n  ('aziz josue', 'MAN'),\n  ('bassole ismael', 'MAN'),\n  ('benediction bodo', 'CHILD'),\n  ('beraka nekalo', 'CHILD'),\n  ('bi gon juldas kom', 'MAN'),\n  ('bitemo christ', 'WOMAN'),\n  ('boboze divin', 'MAN'),\n  ('bodo clement', 'MAN'),\n  ('bodo marie noelle', 'WOMAN'),\n  ('bodo tresor', 'CHILD'),\n  ('bopili dieudonne sept', 'MAN'),\n  ('brunelle coralie', 'WOMAN'),\n  ('cedrick nekalo', 'MAN'),\n  ('celeste hulda meyong oyeh', 'WOMAN'),\n  ('charmel', 'MAN'),\n  ('christelle', 'WOMAN'),\n  ('clara ibovy', 'WOMAN'),\n  ('clarisse', 'WOMAN'),\n  ('colombe', 'CHILD'),\n  ('danie rabat', 'WOMAN'),\n  ('danielle', 'WOMAN'),\n  ('david massamba', 'CHILD'),\n  ('de lucresse', 'WOMAN'),\n  ('de nrice pardieu', 'MAN'),\n  ('deborah', 'WOMAN'),\n  ('desir', 'MAN'),\n  ('diassoukama fortune', 'MAN'),\n  ('djinga jude', 'MAN'),\n  ('djinga michelle', 'WOMAN'),\n  ('donny rabat', 'MAN'),\n  ('dorcia', 'WOMAN'),\n  ('du femme patou', 'WOMAN'),\n  ('ebenezer nekalo', 'CHILD'),\n  ('eden koubatila', 'CHILD'),\n  ('edi njeutcha romuald', 'MAN'),\n  ('edouard tibo', 'MAN'),\n  ('eliel kouassi michel', 'MAN'),\n  ('eliel nekalo', 'CHILD'),\n  ('eliote', 'WOMAN'),\n  ('emeraude', 'CHILD'),\n  ('emma', 'WOMAN'),\n  ('emmanuel franck', 'MAN'),\n  ('emmanuelle gloire', 'WOMAN'),\n  ('emmanuelle grace', 'WOMAN'),\n  ('espoire', 'WOMAN'),\n  ('esteban patou', 'CHILD'),\n  ('esther', 'CHILD'),\n  ('eticault', 'WOMAN'),\n  ('eticault sidney', 'MAN'),\n  ('eva koumbi', 'WOMAN'),\n  ('evans', 'MAN'),\n  ('exauce rabat', 'MAN'),\n  ('fanny', 'WOMAN'),\n  ('ferdinand', 'MAN'),\n  ('flora mieu', 'WOMAN'),\n  ('floriane', 'CHILD'),\n  ('france marie', 'WOMAN'),\n  ('francois', 'MAN'),\n  ('franklin', 'MAN'),\n  ('franz ndokayo', 'MAN'),\n  ('fredo koitan', 'MAN'),\n  ('gabie', 'WOMAN'),\n  ('gedeon', 'CHILD'),\n  ('ghis ngouaka', 'MAN'),\n  ('gilblas tchounand', 'MAN'),\n  ('gilson', 'MAN'),\n  ('gloire', 'MAN'),\n  ('gloria tchounand', 'CHILD'),\n  ('guessan josue n', 'MAN'),\n  ('herveline', 'WOMAN'),\n  ('hili simbeya yannick', 'MAN'),\n  ('ilboudo samuel', 'MAN'),\n  ('israel', 'MAN'),\n  ('jessica', 'WOMAN'),\n  ('john', 'MAN'),\n  ('jordan', 'MAN'),\n  ('josue', 'MAN'),\n  ('jr massamba', 'CHILD'),\n  ('jussy', 'WOMAN'),\n  ('juste', 'MAN'),\n  ('kerene', 'CHILD'),\n  ('keurllie', 'CHILD'),\n  ('kifila stephanie', 'WOMAN'),\n  ('kifila win', 'CHILD'),\n  ('koti raphael', 'MAN'),\n  ('kouadia mariette', 'WOMAN'),\n  ('koubatila louange', 'CHILD'),\n  ('koubatila thibault', 'MAN'),\n  ('kurtiss viawa', 'MAN'),\n  ('lafleur valerie', 'WOMAN'),\n  ('leane', 'WOMAN'),\n  ('louange', 'WOMAN'),\n  ('luca', 'CHILD'),\n  ('lucresse', 'WOMAN'),\n  ('marie nekalo paule', 'WOMAN'),\n  ('mariette s ur', 'WOMAN'),\n  ('marti', 'CHILD'),\n  ('martine', 'WOMAN'),\n  ('marva', 'WOMAN'),\n  ('massamba michael', 'CHILD'),\n  ('matsiona rhonel', 'MAN'),\n  ('mazikou rech', 'MAN'),\n  ('meedh', 'CHILD'),\n  ('melanie raissa', 'WOMAN'),\n  ('melina', 'WOMAN'),\n  ('michelle', 'WOMAN'),\n  ('mircia', 'WOMAN'),\n  ('monique', 'WOMAN'),\n  ('ngoma patou ray', 'MAN'),\n  ('ngoma patou sophia', 'CHILD'),\n  ('nicia', 'WOMAN'),\n  ('nick', 'MAN'),\n  ('nina', 'WOMAN'),\n  ('odette', 'WOMAN'),\n  ('omthega', 'MAN'),\n  ('oreole', 'WOMAN'),\n  ('orly', 'MAN'),\n  ('orthega', 'WOMAN'),\n  ('patkeli', 'MAN'),\n  ('paul', 'MAN'),\n  ('pauline', 'WOMAN'),\n  ('pierre', 'MAN'),\n  ('pn prince', 'MAN'),\n  ('prophete reyes', 'WOMAN'),\n  ('prudence', 'WOMAN'),\n  ('renaelle', 'WOMAN'),\n  ('rhonel', 'MAN'),\n  ('richy', 'MAN'),\n  ('rio', 'MAN'),\n  ('rosine', 'WOMAN'),\n  ('ryma', 'WOMAN'),\n  ('sarra', 'WOMAN'),\n  ('shekina', 'WOMAN'),\n  ('spero', 'MAN'),\n  ('stephanie', 'WOMAN'),\n  ('sysley', 'MAN'),\n  ('tchad', 'MAN'),\n  ('vainqueur', 'MAN'),\n  ('vanessa', 'WOMAN'),\n  ('victoire', 'CHILD'),\n  ('virginie', 'WOMAN'),\n  ('yannick', 'MAN')"
  },
  {
    "kind": "exec",
    "sql": "CREATE TEMP TABLE ccr_merge(old_id text PRIMARY KEY, keep_id text) ON COMMIT DROP"
  },
  {
    "kind": "exec",
    "sql": "WITH k AS (\n  SELECT id, category, pg_temp.ccr_key(\"firstName\" || ' ' || \"lastName\") AS key FROM \"Member\"\n), g AS (\n  SELECT key, min(id) FILTER (WHERE category IS NOT NULL) AS keep_id\n  FROM k WHERE key <> ''\n  GROUP BY key\n  HAVING count(*) > 1 AND count(*) FILTER (WHERE category IS NOT NULL) = 1\n)\nINSERT INTO ccr_merge\nSELECT k.id, g.keep_id FROM k JOIN g USING (key) WHERE k.category IS NULL"
  },
  {
    "kind": "exec",
    "sql": "INSERT INTO ccr_merge\nSELECT o.id, c.id\nFROM (VALUES ('herveline koumb', 'herveline'), ('ayas richy', 'richy')) AS v(old_key, keep_key)\nJOIN LATERAL (SELECT id FROM \"Member\" WHERE pg_temp.ccr_key(\"firstName\" || ' ' || \"lastName\") = v.old_key) o ON true\nJOIN LATERAL (SELECT id FROM \"Member\" WHERE pg_temp.ccr_key(\"firstName\" || ' ' || \"lastName\") = v.keep_key) c ON true\nWHERE (SELECT count(*) FROM \"Member\" WHERE pg_temp.ccr_key(\"firstName\" || ' ' || \"lastName\") = v.old_key) = 1\n  AND (SELECT count(*) FROM \"Member\" WHERE pg_temp.ccr_key(\"firstName\" || ' ' || \"lastName\") = v.keep_key) = 1\nON CONFLICT (old_id) DO NOTHING"
  },
  {
    "kind": "query",
    "sql": "SELECT o.\"firstName\" || ' ' || o.\"lastName\" AS fusionne, c.\"firstName\" || ' ' || c.\"lastName\" AS dans\nFROM ccr_merge m JOIN \"Member\" o ON o.id = m.old_id JOIN \"Member\" c ON c.id = m.keep_id"
  },
  {
    "kind": "exec",
    "sql": "DO $$\nDECLARE r record;\nBEGIN\n  FOR r IN SELECT * FROM ccr_merge LOOP\n    UPDATE \"Attendance\" a SET \"memberId\" = r.keep_id\n      WHERE a.\"memberId\" = r.old_id\n        AND NOT EXISTS (SELECT 1 FROM \"Attendance\" b WHERE b.\"memberId\" = r.keep_id AND b.\"eventId\" = a.\"eventId\");\n    UPDATE \"DepartmentMembership\" d SET role = coalesce(d.role, o.role)\n      FROM \"DepartmentMembership\" o\n      WHERE d.\"memberId\" = r.keep_id AND o.\"memberId\" = r.old_id AND o.\"departmentId\" = d.\"departmentId\";\n    UPDATE \"DepartmentMembership\" a SET \"memberId\" = r.keep_id\n      WHERE a.\"memberId\" = r.old_id\n        AND NOT EXISTS (SELECT 1 FROM \"DepartmentMembership\" b WHERE b.\"memberId\" = r.keep_id AND b.\"departmentId\" = a.\"departmentId\");\n    UPDATE \"Pledge\" SET \"memberId\" = r.keep_id WHERE \"memberId\" = r.old_id;\n    UPDATE \"MemberSubmission\" SET \"memberId\" = r.keep_id WHERE \"memberId\" = r.old_id;\n    UPDATE \"StockMovement\" SET \"beneficiaryMemberId\" = r.keep_id WHERE \"beneficiaryMemberId\" = r.old_id;\n    UPDATE \"SupportRequest\" SET \"memberId\" = r.keep_id WHERE \"memberId\" = r.old_id;\n    UPDATE \"HouseChurch\" SET \"leaderId\" = r.keep_id WHERE \"leaderId\" = r.old_id;\n    IF NOT EXISTS (SELECT 1 FROM \"Group\" WHERE \"leaderMemberId\" = r.keep_id) THEN\n      UPDATE \"Group\" SET \"leaderMemberId\" = r.keep_id WHERE \"leaderMemberId\" = r.old_id;\n    END IF;\n    IF NOT EXISTS (SELECT 1 FROM \"SocialSupportRecord\" WHERE \"memberId\" = r.keep_id) THEN\n      UPDATE \"SocialSupportRecord\" SET \"memberId\" = r.keep_id WHERE \"memberId\" = r.old_id;\n    END IF;\n    IF NOT EXISTS (SELECT 1 FROM \"User\" WHERE \"memberId\" = r.keep_id) THEN\n      UPDATE \"User\" SET \"memberId\" = r.keep_id WHERE \"memberId\" = r.old_id;\n    END IF;\n    -- La fiche conservée récupère ce qui lui manquait.\n    UPDATE \"Member\" c SET\n      \"lastName\"     = CASE WHEN c.\"lastName\" = '' THEN o.\"lastName\" ELSE c.\"lastName\" END,\n      phone          = coalesce(c.phone, o.phone),\n      email          = coalesce(c.email, o.email),\n      title          = coalesce(c.title, o.title),\n      neighborhood   = coalesce(c.neighborhood, o.neighborhood),\n      \"birthDate\"    = coalesce(c.\"birthDate\", o.\"birthDate\"),\n      \"professionalStatus\" = coalesce(c.\"professionalStatus\", o.\"professionalStatus\"),\n      functions      = ARRAY(SELECT DISTINCT unnest(c.functions || o.functions)),\n      \"updatedAt\"    = now()\n    FROM \"Member\" o\n    WHERE c.id = r.keep_id AND o.id = r.old_id;\n    DELETE FROM \"Member\" WHERE id = r.old_id;\n  END LOOP;\nEND $$"
  },
  {
    "kind": "exec",
    "sql": "WITH k AS (\n  SELECT id, pg_temp.ccr_key(\"firstName\" || ' ' || \"lastName\") AS key FROM \"Member\" WHERE category IS NULL\n)\nUPDATE \"Member\" m SET category = e.category, \"updatedAt\" = now()\nFROM k JOIN excel_cat e USING (key)\nWHERE m.id = k.id\n  AND (SELECT count(*) FROM k k2 WHERE k2.key = k.key) = 1"
  },
  {
    "kind": "exec",
    "sql": "INSERT INTO \"Member\" (id, \"firstName\", \"lastName\", category, \"membershipStatus\", functions, \"createdAt\", \"updatedAt\")\nSELECT gen_random_uuid()::text, v.first, '', v.cat::\"MemberCategory\", 'ACTIVE', '{}', now(), now()\nFROM (VALUES ('Patkeli', 'MAN'), ('Charmel', 'MAN'), ('Rio', 'MAN'),\n             ('Monique', 'WOMAN'), ('Deborah', 'WOMAN'), ('Clarisse', 'WOMAN')) AS v(first, cat)\nWHERE NOT EXISTS (\n  SELECT 1 FROM \"Member\" m WHERE pg_temp.ccr_key(m.\"firstName\" || ' ' || m.\"lastName\") = pg_temp.ccr_key(v.first)\n)"
  },
  {
    "kind": "exec",
    "sql": "UPDATE \"Member\" m SET \"membershipStatus\" = 'DEPARTED', \"departedAt\" = coalesce(m.\"departedAt\", now()),\n  \"departureReason\" = coalesce(m.\"departureReason\", v.reason), \"updatedAt\" = now()\nFROM (VALUES ('rolles', 'Retour au pays'), ('emma', 'Retour au pays'), ('dzassouka sublime', 'Retrait personnel')) AS v(key, reason)\nWHERE pg_temp.ccr_key(m.\"firstName\" || ' ' || m.\"lastName\") = v.key\n  AND (SELECT count(*) FROM \"Member\" x WHERE pg_temp.ccr_key(x.\"firstName\" || ' ' || x.\"lastName\") = v.key) = 1"
  },
  {
    "kind": "query",
    "sql": "SELECT \"firstName\", \"lastName\" FROM \"Member\" WHERE category IS NULL AND \"membershipStatus\" = 'ACTIVE' ORDER BY 1"
  }
];

function authorized(key: string | null) {
  if (!key) return false;
  const a = Buffer.from(createHash("sha256").update(key).digest("hex"));
  const b = Buffer.from(KEY_SHA256);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET(request: Request) {
  if (!authorized(new URL(request.url).searchParams.get("cle"))) return new Response("Accès refusé", { status: 401 });
  try {
    const results = await prisma.$transaction(
      async (tx) => {
        const out: unknown[] = [];
        for (const step of STEPS) {
          if (step.kind === "query") out.push(await tx.$queryRawUnsafe(step.sql));
          else await tx.$executeRawUnsafe(step.sql);
        }
        return out;
      },
      { timeout: 110_000, maxWait: 10_000 },
    );
    const [fusions, aClasser] = results;
    return Response.json({ ok: true, fusions, aClasser }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return Response.json({ ok: false, erreur: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
}
