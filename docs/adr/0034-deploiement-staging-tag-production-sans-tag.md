---
id: "ADR-0034"
titre: "Deux pipelines manuels de déploiement staging et production, automatique checks-only"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-18"
---

# Deux pipelines manuels de déploiement, automatique checks-only

## Contexte

Nicolas a d'abord demandé le 2026-12-18 un routage par tag (commit tagué
`staging` → staging, sans tag → production), puis a créé les
**environnements GitHub** `staging` et `production` avec des secrets
homonymes. Le même jour, il change de technique : « je vais changer de
technique de déploiement : 2 pipelines à lancer manuellement ! une
utilisant l'environnement staging et l'autre production ». Cette ADR est
donc amendée : la décision « pipelines manuels » remplace le routage par
tag, qui est abandonné (script de sélection supprimé). Le nom de fichier
de cette ADR, hérité de la première décision, est conservé pour ne pas
casser les liens existants.

Contraintes inchangées : Muse n'a pas la permission `workflows`, les
workflows sont préparés dans `ci/` et copiés par Nicolas dans
`.github/workflows/` (instructions exactes : `ci/README.md`) ; les
environnements GitHub `staging`/`production` portent les mêmes noms de
secrets, sans préfixe (20 noms posés par Nicolas, liste dans
`ci/README.md`), et la variable `SAAS_DEPLOY_ENABLED=true` dans chacun.

## Objectifs

- Déployer en staging uniquement par le pipeline manuel
  « Déployer staging » (environnement GitHub `staging`).
- Déployer en production uniquement par le pipeline manuel
  « Déployer production » (environnement GitHub `production`).
- Aucun déploiement automatique : push, pull request et tags ne lancent
  que les checks et les e2e.
- Environnements totalement séparés : secrets, site Alwaysdata, base
  MySQL et `.env` généré distincts, sans aucun repli d'un environnement
  sur l'autre.

## Description

### Décision

```mermaid
flowchart TD
  PUSH[Push / PR feat/saas-nuxt4] --> AUTO[Pipeline automatique<br/>checks + e2e seulement<br/>aucun environnement, aucun secret]
  MAN1[Actions : Déployer staging<br/>workflow_dispatch] --> STG[checks + e2e<br/>migrations base staging<br/>scp + restart site staging]
  MAN2[Actions : Déployer production<br/>workflow_dispatch] --> PROD[checks + e2e<br/>migrations base production<br/>scp + restart site production]
  STG -.->|secrets et variable<br/>environnement staging| STG
  PROD -.->|secrets et variable<br/>environnement production| PROD
```

- **Pipeline automatique** `ci/saas-nuxt4.yml` : `push` et
  `pull_request` sur `feat/saas-nuxt4`, jobs `checks` et `e2e`
  seulement. Aucun job migrate/deploy/route, aucun environnement GitHub,
  aucun secret, aucune variable d'environnement, aucun tag.
- **Deux pipelines manuels**, `workflow_dispatch` uniquement :
  `ci/deploy-staging.yml` (« Déployer staging », `environment: staging`
  sur les jobs migrate/deploy) et `ci/deploy-production.yml`
  (« Déployer production », `environment: production`). Lancés depuis
  une autre branche que `feat/saas-nuxt4`, ils échouent en le nommant
  dès le job checks.
- Chaque pipeline manuel enchaîne checks/tests/build, e2e, migrations
  Drizzle sur `NUXT_DATABASE_URL` de son environnement (bloquantes :
  `deploy` attend `checks`, `e2e` et `migrate`), puis déploiement
  Alwaysdata : `.env` généré depuis les secrets de l'environnement
  (`scripts/generate-runtime-env.mjs`), scp `.output` + `.env`,
  chmod 600 serveur, redémarrage via l'API Alwaysdata.
- **Secrets homonymes** : exactement les 23 noms posés par Nicolas dans
  chaque environnement (20 initiaux + `NUXT_GEMINI_API_KEY` SPEC-85 +
  `NUXT_AWS_ACCESS_KEY_ID` / `NUXT_AWS_SECRET_ACCESS_KEY` SPEC-86
  synchronisation rôle ↔ groupe Cognito, ADR-0043), aucun préfixe,
  aucun Price ID Stripe (prix en base via l'administration, ADR-0033). Seuls migrate/deploy déclarent l'environnement, seuls
  ils voient ses secrets. Un secret indispensable absent fait échouer
  le déploiement en le nommant, avant tout transfert ;
  `NUXT_PUBLIC_APP_ORIGIN` est exigée depuis l'environnement (en
  staging, l'origine de production n'est jamais appliquée par défaut,
  `DEPLOY_ENVIRONMENT=staging` dans `generate-runtime-env`).
- **Condition du « aucun repli »** : GitHub fait retomber un secret
  absent de l'environnement sur le secret de dépôt (ou d'organisation)
  homonyme. Les secrets homonymes doivent donc vivre **uniquement dans
  les environnements** : suppression des éventuels secrets de dépôt
  homonymes (après la copie des workflows, voir `ci/README.md`). Sans
  cette suppression, un secret staging oublié utiliserait silencieusement
  la valeur de production ; les workflows seuls ne peuvent pas
  distinguer la source d'un secret.
- **Activation** : la variable d'environnement `SAAS_DEPLOY_ENABLED=true`
  de l'environnement cible, lue par une étape « gate » dans chaque job
  migrate/deploy (les variables d'environnement ne sont garanties qu'une
  fois le job démarré dans son environnement, pas dans le `if:` du job).
  Gate fermée = migrations et déploiement sautés, jobs verts.
- **Duplication assumée** des deux pipelines manuels (identiques au nom
  de l'environnement près, symétrie vérifiée par test) plutôt qu'un
  workflow réutilisable `workflow_call` : les secrets et variables
  d'environnement dans un workflow appelé ne sont pas vérifiables
  localement, et il ajouterait un quatrième fichier à copier à la main.
  Toute modification doit être appliquée aux deux fichiers.
- **Concurrence** par environnement (`group: deploy-staging` /
  `deploy-production`, `cancel-in-progress: false`) : deux déploiements
  du même environnement sont mis en file, jamais annulés.
- Le routage par tag est supprimé : plus de déclencheur tag, plus de job
  `route`, `scripts/select-deploy-environment.mjs` et ses tests de
  routage sont supprimés, remplacés par des tests de structure des trois
  workflows préparés dans `ci/`.

### Conséquences

Déployer devient un geste explicite et séparé par environnement, sans
course branche/tag ni risque de production accidentelle sur push. Le
prix : plus de déploiement automatique du tout — chaque mise en
production ou en staging demande un clic dans l'onglet Actions — et deux
fichiers de pipeline manuel à maintenir en symétrie. Tant que Nicolas
n'a pas copié les trois workflows, l'ancien workflow automatique reste
actif et peut encore déployer en production sur push.

### Autres options

- **Routage par tag** (première version de cette ADR : tag `staging` →
  staging, sans tag → production, autre tag → rien, job `route` lisant
  les tags du commit) : abandonnée le 2026-12-18 au profit des pipelines
  manuels décidés par Nicolas. Elle exposait en outre à une course
  push branche puis tag pouvant partir en production.
- **Workflow réutilisable `workflow_call`** paramétré par
  l'environnement : écarté, secrets/variables d'environnement dans le
  workflow appelé non vérifiables localement et quatrième fichier à
  copier à la main ; duplication assumée et testée en symétrie.
- **Secrets préfixés au niveau dépôt** : remplacée dès la création des
  environnements GitHub par Nicolas ; le risque de repli sur secret de
  dépôt homonyme est traité par leur suppression (condition ci-dessus).
- **Un seul pipeline manuel avec choix d'environnement en entrée**
  (`workflow_dispatch` + `inputs`) : écarté, Nicolas a demandé deux
  pipelines, un par environnement ; deux noms distincts dans l'onglet
  Actions rendent la cible impossible à confondre.

## Contraintes et limites

- Tant que Nicolas n'a pas copié les trois workflows préparés dans `ci/`
  vers `.github/workflows/`, les pipelines manuels n'existent pas dans
  l'onglet Actions et l'ancien workflow automatique peut encore déployer
  en production sur push — y compris le push du commit préparant ces
  pipelines. Instructions exactes et ordre des opérations :
  `ci/README.md`.
- Tant que les éventuels secrets de dépôt homonymes ne sont pas
  supprimés, le « aucun repli » n'est pas garanti (repli GitHub).
- Les valeurs des secrets d'environnement ne sont pas vérifiables par
  Muse : si les valeurs staging copiaient celles de la production,
  « Déployer staging » déploierait sur la production. Vérifier aussi les
  règles de protection des environnements (approbation manuelle,
  restriction de branches) : elles peuvent bloquer ou retarder un
  déploiement manuel.

## Validation

Unitaires `tests/unit/saasDeployPipelines.test.ts` (9 cas : automatique
checks-only sans déploiement ni environnement ni secret, staging manuel
sur environnement staging, production manuel sur environnement
production, ensemble exact des 20 secrets sans préfixe ni Price ID, gate
`SAAS_DEPLOY_ENABLED` en variable d'environnement, migrations et secrets
indispensables nommés avant transfert, origine staging sans défaut
production, déploiement Alwaysdata scp/chmod 600/restart, aucun routage
par tag ni script de sélection et symétrie des deux manuels) ; les tests
lisent `ci/` et passent donc avant comme après la copie. Syntaxe YAML
des trois workflows vérifiée localement. Le comportement réel ne sera
prouvé qu'après copie par Nicolas et premier lancement manuel de chaque
pipeline.

## Références

[SPEC-78](../specifications/78-deploiement-alwaysdata.md) ·
[ADR-0028](0028-deploiement-alwaysdata-output-racine.md) ·
`ci/README.md` · `ci/saas-nuxt4.yml` · `ci/deploy-staging.yml` ·
`ci/deploy-production.yml` ·
`docs/technique/variables-environnement-saas.md`
