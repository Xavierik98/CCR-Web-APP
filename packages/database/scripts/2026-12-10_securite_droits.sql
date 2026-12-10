-- Sécurité : l'application lit la base par Prisma (rôle du serveur), jamais
-- par l'API publique de Supabase. On retire donc tout droit sur les tables aux
-- rôles publics (anon, authenticated), en plus de la sécurité par ligne
-- (RLS) déjà active sur chaque table sans aucune règle d'ouverture.
-- Le stockage des fichiers (schéma storage) n'est pas concerné.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
-- Toute nouvelle table : RLS activé d'office (ceinture et bretelles).
DO $$ DECLARE t record; BEGIN
  FOR t IN SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.relname);
  END LOOP;
END $$;
-- La fonction utilisée par le stockage reste appelable par les connectés seulement.
REVOKE ALL ON FUNCTION public.is_intranet_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_intranet_user() TO authenticated;
