-- Ma fiche : choix « Je suis nouveau / nouvelle » et comment la personne a connu l'église.
ALTER TABLE "MemberSubmission" ADD COLUMN IF NOT EXISTS "isNewcomer" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "MemberSubmission" ADD COLUMN IF NOT EXISTS "howHeard" TEXT;
SELECT count(*) AS colonnes FROM information_schema.columns WHERE table_name = 'MemberSubmission' AND column_name IN ('isNewcomer', 'howHeard');
