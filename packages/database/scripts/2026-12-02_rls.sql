-- Active la sécurité au niveau des lignes (RLS) sur toutes les tables du
-- schéma public. L'intranet et le site lisent la base uniquement par le
-- serveur (Prisma, rôle propriétaire, non concerné par la RLS) ; sans RLS, la
-- clé publique de Supabase, visible dans le navigateur, permettrait de lire
-- les tables par l'API REST. Aucune règle n'est créée : tout accès par cette
-- API est refusé. Le stockage des médias (schéma storage) garde ses règles.
-- À exécuter une fois dans Supabase > SQL Editor ; peut être relancé.

DO $$
DECLARE t record;
BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname = 'public' LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;

SELECT tablename AS table, rowsecurity AS rls_active FROM pg_tables WHERE schemaname = 'public' ORDER BY 1;
