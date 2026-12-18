---
id: "ADR-0034"
titre: "Déploiement staging si tag staging, production sans tag, rien sinon"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-18"
---

# Déploiement staging par tag, production sans tag

## Contexte

Nicolas demande le 2026-12-18 : « adapter le pipeline pour déployer sur
l'environnement staging si le commit a un tag "staging" et "production"
si le commit n'a pas de tag ». Jusqu'ici, tout push sur `feat/saas-nuxt4`
déployait en production (Alwaysdata, ADR-0028), sans environnement de
préproduction. Contrainte technique : un push de branche ne transporte
pas les tags du commit dans le contexte GitHub Actions — le workflow ne
« voit » pas spontanément qu'un tag pointe sur le commit poussé. Muse
n'a pas la permission `workflows` : le workflow mis à jour est préparé
dans `ci/saas-nuxt4.yml` et copié par Nicolas dans
`.github/workflows/saas-nuxt4.yml` (instructions : `ci/README.md`).
Amendement du même jour : Nicolas a créé les **environnements GitHub**
`staging` et `production` (« nan j'ai créé des environnements ») ; la
première version de cette ADR, à secrets préfixés, est remplacée par
des secrets homonymes dans chaque environnement (décision ci-dessous).

## Objectifs

- Commit tagué `staging` → déploiement staging uniquement.
- Commit sans tag → déploiement production, comportement inchangé.
- Commit portant tout autre tag → aucun déploiement (choix le plus sûr,
  à valider par Nicolas).
- Environnements totalement séparés : secrets, site Alwaysdata, base
  MySQL et `.env` généré distincts, sans aucun repli d'un environnement
  sur l'autre.

## Description

### Décision

```mermaid
flowchart TD
  PUSH[Push branche feat/saas-nuxt4<br/>et/ou tag staging] --> ROUTE[Job route : git fetch des tags<br/>git tag --points-at SHA]
  ROUTE -->|événement tag staging<br/>commit sur la branche| STG[Staging]
  ROUTE -->|branche, aucun tag| PROD[Production]
  ROUTE -->|branche + tag staging| NONE1[Aucun déploiement<br/>le run tag fait le staging]
  ROUTE -->|autre tag / PR / hors branche| NONE2[Aucun déploiement]
  STG --> MIGS[Migrations : NUXT_DATABASE_URL<br/>de l'environnement staging]
  PROD --> MIGP[Migrations : NUXT_DATABASE_URL<br/>de l'environnement production]
  MIGS --> DEPS[scp + restart site staging<br/>secrets de l'environnement staging]
  MIGP --> DEPP[scp + restart site production<br/>secrets de l'environnement production]
```

- Double déclencheur : `push` sur la branche `feat/saas-nuxt4` **et** sur
  le tag `staging` (les autres tags ne déclenchent pas le workflow). Le
  job `route`, en tête, récupère les tags et la branche
  (`git fetch --force`), liste les tags pointant sur le commit poussé et
  applique la règle via `scripts/select-deploy-environment.mjs`
  (fonction pure testée, `tests/unit/saasDeployRouting.test.ts`).
- Push branche + tag dans le même push : le run branche voit le tag
  `staging` sur le commit et ne déploie rien ; le run tag déploie en
  staging. Ni double déploiement, ni production accidentelle.
- Le tag `staging` est mobile (`git tag -f staging`, push forcé) et doit
  pointer sur un commit de `feat/saas-nuxt4` (vérifié par
  `git merge-base --is-ancestor`), sinon aucun déploiement.
- **Environnements GitHub** `staging` et `production` créés par Nicolas.
  Les jobs `migrate` et `deploy` — un seul couple, paramétré, sans
  duplication — déclarent
  `environment: ${{ needs.route.outputs.environment }}`, soit
  `environment: staging` ou `environment: production` selon le routage.
  Les secrets portent les **mêmes noms dans chaque environnement**,
  sans préfixe : exactement les 20 noms posés par Nicolas le 2026-12-18
  (liste dans `ci/README.md`, vérifiée par test unitaire contre le
  workflow) — dont `NUXT_DATABASE_URL` pour les migrations et le
  runtime, aucun Price ID Stripe, aucun `NUXT_AWS_*`. Les
  secrets d'environnement n'étant accessibles qu'aux jobs déclarant
  l'environnement, `route`/`checks`/`e2e` n'en voient aucun. Un secret
  indispensable absent fait échouer le déploiement de l'environnement
  cible en le nommant, avant tout transfert. Liste exacte : `ci/README.md`
  et `docs/technique/variables-environnement-saas.md`.
- **Condition du « aucun repli »** : GitHub fait retomber un secret absent
  de l'environnement sur le secret de dépôt (ou d'organisation) homonyme.
  Les secrets homonymes doivent donc vivre **uniquement dans les
  environnements** : suppression des éventuels secrets de dépôt
  homonymes. Sans cette suppression, un secret staging oublié utiliserait
  silencieusement la valeur de production ; le workflow seul ne peut pas
  distinguer la source d'un secret.
- Activation : la variable d'environnement `SAAS_DEPLOY_ENABLED=true`,
  posée dans `staging` et `production`, lue par une étape « gate » dans
  chaque job migrate/deploy (les variables d'environnement ne sont
  garanties qu'une fois le job démarré dans son environnement, pas dans
  le `if:` du job). La règle par tag choisit la cible ; pas de variable
  staging séparée.
- `NUXT_PUBLIC_APP_ORIGIN` est exigée dans les deux environnements :
  l'origine publique vient de l'environnement cible. En staging,
  `scripts/generate-runtime-env.mjs` n'applique pas l'origine de
  production par défaut (`DEPLOY_ENVIRONMENT=staging`).
- Aucun Price ID Stripe en secret (prix en base via l'administration,
  ADR-0033), aucun `NUXT_AWS_*` (aucun code ne l'utilise).
- Concurrence par référence (`cancel-in-progress: false`) : les runs
  d'une même référence sont mis en file, un déploiement en cours va au
  bout.

### Conséquences

Déployer en staging devient un geste explicite et réversible :
`git tag -f staging && git push --atomic origin feat/saas-nuxt4 staging`.
La production reste le comportement par défaut d'un push sans tag ; ses
secrets vivent dans l'environnement `production` (mêmes noms qu'en
staging, valeurs propres à chaque environnement). Le prix : un tag `staging` oublié sur
le commit courant bloque le déploiement production de ce commit (il faut
pousser un nouveau commit sans tag, ou déplacer/supprimer le tag), et le
staging n'existe réellement qu'après création du site Alwaysdata, de la
base et des secrets par Nicolas.

### Autres options

- **Déclencheur tag seul, sans lecture des tags sur push branche** :
  rejeté — un push branche + tag simultané déploierait aussi en
  production, exactement l'accident à éviter.
- **Lecture des tags seule, sans déclencheur tag** : rejeté — pousser le
  seul tag ne déclencherait aucun run, donc aucun déploiement staging.
- **Secrets préfixés au niveau dépôt** (première version de cette ADR) :
  remplacée le 2026-12-18 par les environnements GitHub créés par
  Nicolas. Le risque qui avait fait écarter les environnements — repli
  d'un secret absent sur le secret de dépôt homonyme — est traité par la
  suppression des secrets de dépôt homonymes (condition ci-dessus).
- **Jobs dupliqués par environnement ou workflow réutilisable** : écartés,
  un seul couple migrate/deploy paramétré par l'environnement routé est
  plus simple et lisible.
- **Expression `cond && secret staging || secret production`** : rejetée
  pour la même raison (valeur vide = repli production).

## Contraintes et limites

- Course résiduelle : pousser la branche seule puis le tag quelques
  secondes plus tard peut laisser le run branche partir en production
  avant l'arrivée du tag ; le push atomique branche + tag la supprime.
  Aucun mécanisme GitHub Actions ne peut connaître un tag pas encore
  poussé.
- Tant que Nicolas n'a pas supprimé les éventuels secrets de dépôt
  homonymes, créé le site/base staging et copié `ci/saas-nuxt4.yml` dans
  `.github/workflows/`, le staging n'est pas testé de bout en bout ; seul
  le routage et la structure du workflow sont vérifiés par les tests
  unitaires. Vérifier aussi les règles de protection des environnements
  (approbation manuelle, restriction branches/tags) : elles peuvent
  bloquer ou retarder un déploiement.
- « Autre tag = aucun déploiement » est le choix sûr par défaut, à
  valider par Nicolas (par exemple s'il veut un jour des tags de version
  déployant en production).

## Validation

Unitaires `tests/unit/saasDeployRouting.test.ts` (9 cas : production sans
tag, staging par tag, branche + tag staging sans production, autre tag,
tag hors branche, PR/autre branche, origine staging sans défaut
production, structure du workflow `ci/` sur environnements sans secret
préfixé) ; syntaxe YAML du workflow vérifiée localement ; typecheck,
unitaires, composants, couverture et build verts localement. Le chemin
production du nouveau workflow ne sera prouvé qu'au premier push sans
tag suivant la copie par Nicolas ; le staging, au premier tag
`staging`. Les valeurs des secrets d'environnement ne sont pas
vérifiables par Muse : si les valeurs staging copiaient celles de la
production, le staging déploierait sur la production.

## Références

[SPEC-78](../specifications/78-deploiement-alwaysdata.md) ·
[ADR-0028](0028-deploiement-alwaysdata-output-racine.md) ·
`ci/README.md` · `ci/saas-nuxt4.yml` ·
`scripts/select-deploy-environment.mjs` ·
`docs/technique/variables-environnement-saas.md`
