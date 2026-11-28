-- Nettoyage des départements : supprimer les entrées qui ne sont pas des vrais départements

-- Les vrais départements
-- 1. Louange
-- 2. Communication & Digital
-- 3. Finances
-- 4. Social
-- 5. Service d'ordre
-- 6. JCCR (Jeunesse)
-- 7. Trésorerie
-- 8. Partenariat
-- 9. Responsables des églises de maison
-- 10. Interception (?)

-- À supprimer (ce ne sont pas des départements) :
-- - Fils d'Abraham
-- - Fortuné (prénom)
-- - Grace Emmanuelle (prénoms)
-- - Jonathan (prénom)
-- - Les femmes (groupe, pas département)
-- - Samuel (prénom)
-- - Organisation (c'est un concept, pas un département)
-- - Ecodim (c'est un groupe enfant, pas département)

-- Supprimer les mauvaises entrées
DELETE FROM "Department"
WHERE name IN (
  'Fils d''Abraham',
  'Fortuné',
  'Grace Emmanuelle',
  'Jonathan',
  'Les femmes',
  'Samuel',
  'Organisation',
  'Ecodim'
);

-- Vérifier les départements restants
-- SELECT name FROM "Department" ORDER BY name;

-- Si JCCR existe, s'assurer que c'est bien "JCCR" (pas d'autres variantes)
UPDATE "Department"
SET name = 'JCCR'
WHERE name ILIKE 'JCCR%' AND name != 'JCCR';
