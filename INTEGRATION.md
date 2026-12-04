# Branche d'intégration `integration/asv-plan` (site)

Réunit les 4 PR du site pour tester en local. **Ne jamais fusionner cette branche** ; chaque PR se fusionne seule, après sa PR API et sa migration (fusionner sur `main` déploie le site).

| PR | Branche | API nécessaire |
|---|---|---|
| #1 Importer un article par son adresse | `feat/pro-import-article` | api-actuWorld #12 + RECO-SRC #5 |
| #2 Contester un verdict | `feat/pro-contestation` | api-actuWorld #14 (migration `verification_disputes`) |
| #3 Clés API dans /pro/compte | `feat/pro-api-keys-ecran` | api-actuWorld #11 (migration `pro_api_keys`) |
| #4 Page équipe | `feat/pro-equipes` | api-actuWorld #15 (migration `pro_orgs`, `PRO_TEAMS_ENABLED=true`) |

Conflit résolu : `actuworld-site/src/lib/pro/api.ts` (chaque branche ajoute un import et une méthode à `proApi` : tout gardé).

## Tester en local
1. RECO-SRC `integration/asv-plan` : `cd backend && python scripts/run_local.py` (port 8000).
2. API `integration/asv-plan` : `cd api && npm ci && RECO_SRC_API_URL=http://localhost:8000 npm run dev` (port 3000), avec les migrations appliquées sur la base locale (Supabase CLI, voir `docs/infra/LANCER-DEV.md`).
3. Site : `cd actuworld-site && npm ci`, puis `VITE_API_URL=http://localhost:3000/api npm run dev`.

## Vérifié
`tsc --noEmit -p tsconfig.app.json` et `npm run build` passent. Vitest : 76 passés, 2 échecs dans `tests/auth-confirm.test.ts` qui existent déjà sur `main`.
Lien de la doc API masqué (`PRO_API_DOC_URL = null`) tant que la page publique n'existe pas.
