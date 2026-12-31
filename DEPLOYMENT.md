# Guide de Déploiement Vercel

## ⚠️ DÉPLOIEMENTS ÉCHOUENT? VOICI LA SOLUTION

### 1. Variables d'Environnement Manquantes

**Le problème:** Vercel n'a pas les credentials Supabase.

**Solution:** Sur Vercel Dashboard:
1. Projet `ccr-famille-intranet`
2. Settings → Environment Variables
3. Ajouter ces variables:

```
DATABASE_URL=postgresql://postgres.xxxxx:password@aws-0-eu-west-1.pooler.supabase.com:6543/postgres?pgbouncer=true
DIRECT_URL=postgresql://postgres.xxxxx:password@aws-0-eu-west-1.pooler.supabase.com:5432/postgres
```

Les valeurs exactes sont dans:
- Supabase Dashboard → Project Settings → Database → Connection Pooler (pour DATABASE_URL)
- Supabase Dashboard → Project Settings → Database → Connection String (pour DIRECT_URL)

### 2. Migrations Prisma

Le build Vercel ne lance que `prisma generate` : les migrations ne sont pas
appliquées au déploiement. Les changements de base sont fournis en scripts SQL
dans `packages/database/scripts/`, à exécuter une fois dans Supabase > SQL Editor.
Les scripts qui contiennent des noms ou des numéros de membres ne vont jamais dans
le dépôt : ils restent dans `packages/database/scripts/prive/`, ignoré par Git.

### 3. Node Version

Vérifiez que Vercel utilise Node 20 ou plus:
- Settings → Node.js Version → 20.x

### 4. Build Configuration

Vercel devrait détecter Turbo automatiquement. Si pas de build:
- Paramètre de build personnalisé: `pnpm build`
- Répertoire d'output: `.next` (pour chaque app)

### 5. Routes & Rewrites

Les deux apps (intranet + public) tournent via:
- `/api` → Intranet API
- `/mise-a-jour` → Public QR form
- `/admin-setup` → Admin setup dashboard

Vérifier qu'aucune route n'entre en conflit.

## ✅ Checklist Déploiement

- [ ] DATABASE_URL défini dans Vercel
- [ ] DIRECT_URL défini dans Vercel
- [ ] Node.js version 20+
- [ ] Build réussit localement: `npm run build`
- [ ] Prisma migrations appliquées: `npx prisma migrate deploy`
- [ ] Déploiement Vercel redémarré après env vars ajoutées

## 🚀 Après le premier déploiement réussi

L'app doit:
1. Afficher la page d'accueil (public)
2. Rediriger vers login si pas authentifié
3. Afficher le formulaire Ma fiche via QR
4. Admin setup dashboard accessible

Si toujours échoué → Partager les logs Vercel complets.
