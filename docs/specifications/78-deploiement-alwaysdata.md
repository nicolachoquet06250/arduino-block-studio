---
id: "SPEC-78"
titre: "Déploiement Alwaysdata du SaaS Nuxt 4"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Déploiement Alwaysdata du SaaS Nuxt 4

## Contexte

Le SaaS proposé en [SPEC-73](73-saas-vue-ensemble-plans.md) ne peut pas vivre sur
GitHub Pages : il faut un serveur Node (routes Nuxt, webhooks Stripe, appels
Cognito/Abby) et une base MySQL. Nicolas a décidé le 2026-12-16 un **site
Alwaysdata Node dédié**, déployé par GitHub Actions (scp + redémarrage via l'API
REST Alwaysdata). La décision est justifiée dans
[ADR-0028](../adr/0028-deploiement-alwaysdata-output-racine.md). Le workflow de
déploiement est un **lot ultérieur** : au lot 1, rien n'est déployé, aucun site
Alwaysdata n'est créé pour ce SaaS, et l'accès GitHub de Muse n'a de toute façon
pas la permission `workflows` pour écrire les fichiers de workflow.

## Objectifs

- Déployer le build Nuxt 4 de la branche `feat/saas-nuxt4` sur Alwaysdata de façon
  reproductible, sans publier quoi que ce soit sur `gh-pages`.
- Régénérer la configuration serveur depuis des secrets GitHub Actions individuels,
  sans jamais versionner de valeur secrète.
- Bloquer le déploiement si les migrations de base de données échouent.

## Description

### Comportement

Pipeline de déploiement manuel (lot ultérieur, sur la branche SaaS puis sur la
branche qui lui succédera ; déclenchement et environnements ci-dessous) :

1. Installation des dépendances, typecheck, tests Vitest et Playwright.
2. En CI, `npm run build` exécute [le nettoyage de `.output/`](../../ci/clean-nuxt-output.mjs)
   sur le runner avant que Nuxt 4 ne recrée ce dossier. Le build s'arrête si
   le nettoyage échoue. Cette étape respecte le site déjà déployé.
3. **Migrations Drizzle** versionnées appliquées à la base MySQL Alwaysdata ;
   **si une migration échoue, le déploiement est bloqué** et l'ancienne version
   continue de servir ([ADR-0026](../adr/0026-mysql-alwaysdata-drizzle.md)).
4. Variables runtime **générées par le pipeline depuis les secrets GitHub
   Actions** (décision Nicolas 2026-12-17) : le job deploy produit
   `.env` (`scripts/generate-runtime-env.mjs`, un secret par
   variable, pas un `.env` entier stocké en secret), le transfère par scp à
   côté de `.output/`, restreint ses permissions, et le plugin Nitro
   `server/plugins/runtime-env.ts` le charge au démarrage — le serveur
   construit ne lisant pas `.env` tout seul. Secret absent = variable omise,
   avertissement dans le log, dégradation propre, déploiement non bloqué.
   Rotation : changer le secret GitHub puis relancer le pipeline. Liste
   exacte : `docs/technique/variables-environnement-saas.md`.
5. Transfert par **scp-action** : le dossier **`.output/` lui-même est à la racine
   du déploiement** — on ne l'aplatit pas (on ne copie pas son contenu à la place
   du dossier). Le site Alwaysdata démarre avec `.output/server/index.mjs`.
6. **Redémarrage du site via l'API REST Alwaysdata**, puis vérification que le site
   répond (page d'accueil et route de santé si retenue) avant de déclarer le
   déploiement réussi.

Le domaine du site Alwaysdata dédié est **à choisir** ; tout domaine cité dans les
maquettes ou exemples n'est qu'un exemple et ne doit pas être présenté comme réel.

### Environnements staging et production : deux pipelines manuels (2026-12-18, ADR-0034 amendé)

Décision de Nicolas : « 2 pipelines à lancer manuellement ! une utilisant
l'environnement staging et l'autre production ». Le routage par tag
`staging` envisagé le même jour est abandonné.

```mermaid
flowchart TD
  PUSH[Push / PR feat/saas-nuxt4] --> AUTO[Pipeline automatique<br/>checks + e2e seulement, aucun déploiement]
  MAN1[Actions : Déployer staging<br/>workflow_dispatch] --> STG[Environnement GitHub staging<br/>migrations + déploiement staging]
  MAN2[Actions : Déployer production<br/>workflow_dispatch] --> PROD[Environnement GitHub production<br/>migrations + déploiement production]
```

- **Pipeline automatique** (`ci/saas-nuxt4.yml`) : push et pull request
  sur `feat/saas-nuxt4`, checks et e2e seulement, aucun environnement,
  aucun secret, aucun déploiement.
- **Deux pipelines manuels** (`workflow_dispatch` uniquement) :
  « Déployer staging » (`ci/deploy-staging.yml`,
  `environment: staging`) et « Déployer production »
  (`ci/deploy-production.yml`, `environment: production`). Lancés depuis
  une autre branche que `feat/saas-nuxt4`, ils échouent en le nommant.
  Chacun enchaîne checks/tests/build, e2e, migrations Drizzle sur la
  base de son environnement (bloquantes), puis déploiement Alwaysdata
  (`.env` généré depuis les secrets de l'environnement, scp, chmod 600
  serveur, redémarrage API).
- Cibles = **environnements GitHub** `staging` et `production` créés par
  Nicolas. Seuls les jobs migrate et deploy de chaque pipeline manuel
  déclarent l'environnement ; mêmes noms de secrets dans chaque
  environnement, sans préfixe : exactement les 20 noms posés par
  Nicolas (liste ci-dessous et dans `ci/README.md`), dont
  `NUXT_DATABASE_URL` pour les migrations et le runtime, aucun Price
  ID Stripe. Site Alwaysdata et base MySQL distincts par environnement,
  migrations sur la base de l'environnement cible uniquement, `.env`
  généré depuis ses secrets, origine publique
  (`NUXT_PUBLIC_APP_ORIGIN`) exigée depuis l'environnement. Secret
  indispensable absent = échec nommé avant transfert, aucun repli sur
  l'autre environnement — à condition que les éventuels secrets de
  dépôt homonymes soient supprimés, GitHub faisant sinon retomber un
  secret d'environnement absent sur le secret de dépôt. Activation par
  la variable d'environnement `SAAS_DEPLOY_ENABLED=true` de
  l'environnement cible, lue par une étape gate dans chaque job. Liste
  exacte des secrets par environnement et procédure : `ci/README.md`.
- Les deux pipelines manuels sont dupliqués à dessein (symétrie vérifiée
  par test) plutôt qu'un workflow réutilisable, dont les
  secrets/variables d'environnement ne sont pas vérifiables localement.
- Les trois workflows à jour sont préparés dans `ci/` ; Nicolas les copie
  dans `.github/workflows/` (permission `workflows` absente côté
  Muse). Tant que la copie n'est pas faite, l'ancien workflow
  automatique reste actif et peut encore déployer en production sur
  push, et les pipelines manuels n'existent pas dans l'onglet Actions.

### Données et règles métier

Secrets d'environnement posés par Nicolas le 2026-12-18 (**noms
uniquement, aucune valeur**), liste exacte identique en `staging` et en
`production` — le workflow n'en référence aucun autre :

`ALWAYSDATA_API_TOKEN`, `ALWAYSDATA_SITE_ID`, `NUXT_ABBY_API_KEY`,
`NUXT_ABBY_BASE_URL`, `NUXT_ABBY_VAT_CODE`, `NUXT_AWS_ACCESS_KEY_ID`,
`NUXT_AWS_SECRET_ACCESS_KEY`, `NUXT_COGNITO_CLIENT_ID`,
`NUXT_COGNITO_CLIENT_SECRET`, `NUXT_COGNITO_REGION`,
`NUXT_COGNITO_USER_POOL_ID`, `NUXT_DATABASE_URL`, `NUXT_GEMINI_API_KEY`,
`NUXT_PUBLIC_APP_ORIGIN`, `NUXT_SAAS_OWNER_EMAIL`,
`NUXT_STRIPE_SECRET_KEY`, `NUXT_STRIPE_TRIAL_DAYS`,
`NUXT_STRIPE_WEBHOOK_SECRET`, `SSH_HOST`, `SSH_PASSWORD`, `SSH_PORT`,
`SSH_TARGET_DIR`, `SSH_USER`. Variable d'environnement :
`SAAS_DEPLOY_ENABLED=true`.

- Aucun Price ID Stripe en secret (prix sélectionnés en administration,
  persistés en base, ADR-0033) ; `NUXT_AWS_ACCESS_KEY_ID` / `NUXT_AWS_SECRET_ACCESS_KEY` (SPEC-86, synchronisation rôle ↔ groupe Cognito, IAM limité aux groupes du pool).
- Les variables runtime vivent uniquement dans les secrets
  d'environnement ; le fichier `.env` généré n'est ni committé, ni
  affiché dans les journaux du pipeline (noms seulement), et ses
  permissions serveur sont restreintes.

### Erreurs et cas limites

- Migration en échec : déploiement bloqué, ancienne version toujours en ligne,
  erreur visible dans le pipeline ; pas de déploiement « quand même ».
- Transfert scp interrompu : le redémarrage n'a pas lieu tant que le transfert
  n'est pas complet et vérifié.
- Redémarrage API en échec ou site qui ne répond pas après redémarrage : le
  pipeline échoue bruyamment ; la procédure de retour arrière (redéployer le
  `.output/` précédent) est à documenter au lot déploiement.
- Secret manquant : le pipeline échoue avant le transfert, en nommant le secret
  absent (jamais sa valeur).

## Contraintes et limites

- `main` gelée et rien sur `gh-pages` pendant le chantier SaaS
  ([SPEC-73](73-saas-vue-ensemble-plans.md)) ; le déploiement Alwaysdata ne
  concerne que la branche SaaS.
- L'accès GitHub de Muse n'a pas la permission `workflows` : le fichier de
  workflow du lot déploiement devra être créé par Nicolas ou par un accès disposant
  de cette permission ; cette spec ne prétend pas le contraire.
- Aucune valeur secrète, aucun hôte réel et aucun domaine réel dans cette spec :
  noms et exemples seulement.
- Lot 1 : spec proposée, aucun déploiement n'existe encore.

## Validation

Lot déploiement (ultérieur) : pipeline vert de bout en bout sur le site dédié,
migration volontairement en échec bloquant bien le déploiement, `.output/` présent
tel quel à la racine du déploiement, démarrage `.output/server/index.mjs` vérifié,
redémarrage API effectif, home et éditeur gratuit répondant après déploiement.
Aucune de ces vérifications n'a eu lieu au lot 1.

## Références

[SPEC-73 — Vue d'ensemble SaaS et plans](73-saas-vue-ensemble-plans.md) ·
[SPEC-74 — Comptes Cognito et MFA](74-comptes-cognito-mfa.md) ·
[SPEC-77 — Abonnements Stripe et facturation Abby](77-abonnements-stripe-facturation-abby.md) ·
[ADR-0024 — Nuxt 4 full-stack](../adr/0024-nuxt4-full-stack-saas.md) ·
[ADR-0026 — MySQL Alwaysdata + Drizzle](../adr/0026-mysql-alwaysdata-drizzle.md) ·
[ADR-0028 — Déploiement Alwaysdata, `.output/` à la racine](../adr/0028-deploiement-alwaysdata-output-racine.md) ·
[ADR-0034 — Deux pipelines manuels staging/production, automatique checks-only](../adr/0034-deploiement-staging-tag-production-sans-tag.md) ·
`ci/README.md` (copie des trois workflows, environnements et secrets)
