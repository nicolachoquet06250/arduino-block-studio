---
id: "CI-SAAS-README"
titre: "Pipeline SaaS — copie du workflow et environnement staging"
type: "technique"
statut: "implémenté"
mise_a_jour: "2026-12-18"
---

# Pipeline SaaS — copie du workflow et environnement staging

## Contexte

L'accès GitHub de Muse n'a pas la permission `workflows` : le workflow à
jour est préparé ici, dans `ci/saas-nuxt4.yml`, et **Nicolas le copie**
dans `.github/workflows/saas-nuxt4.yml`. Tant que la copie n'est pas faite,
la CI tourne avec l'ancien workflow (production uniquement, inchangé).

## Objectifs

Routage par tag (ADR-0034) : staging si tag `staging`, production sans
tag, aucun déploiement pour tout autre tag.

## Description

### Règle de routage (ADR-0034)

| Situation | Déploiement |
|---|---|
| Commit poussé sur `feat/saas-nuxt4` **sans tag** | **Production** (comme avant) |
| Commit portant le tag **`staging`** | **Staging** |
| Commit portant **tout autre tag** | **Aucun** (choix sûr, à valider par Nicolas) |
| Pull request | Aucun (checks + e2e seulement) |

Un push de branche ne transporte pas les tags du commit dans le contexte
GitHub Actions. Le workflow se déclenche donc sur le push de la branche
**et** sur le push du tag `staging` ; le job `route` récupère les tags
(`git fetch`) et liste ceux qui pointent sur le commit poussé
(`git tag --points-at <sha>`, logique testée dans
`scripts/select-deploy-environment.mjs`) :

- push branche + tag dans le même push → le run branche voit le tag
  `staging` et ne déploie rien, le run tag déploie en staging (pas de
  double déploiement, pas de production accidentelle) ;
- push branche seul, commit déjà tagué `staging` → aucun déploiement
  (re-pousser le tag pour redéployer en staging) ;
- le tag `staging` doit pointer sur un commit de `feat/saas-nuxt4`,
  sinon aucun déploiement.

**Course à éviter** : pousser la branche seule puis le tag quelques
secondes plus tard peut laisser le run branche démarrer avant l'arrivée
du tag et partir en production. Toujours pousser les deux ensemble :

```bash
# Déployer en staging le commit courant :
git tag -f staging
git push --atomic origin feat/saas-nuxt4 staging

# Déployer en production : pousser la branche sans tag sur ce commit.
git push origin feat/saas-nuxt4
```

Le tag `staging` est un tag **mobile** : `-f` le déplace sur le nouveau
commit, le push forcé du tag déclenche le déploiement staging.

### Copie du workflow par Nicolas (exacte)

Depuis un clone à jour de la branche `feat/saas-nuxt4` :

```bash
git checkout feat/saas-nuxt4
git pull
cp ci/saas-nuxt4.yml .github/workflows/saas-nuxt4.yml
git add .github/workflows/saas-nuxt4.yml
git commit -m "ci(saas): routage staging par tag, production sans tag (ADR-0034)"
git push origin feat/saas-nuxt4
```

Ce push ne porte pas de tag : il déploiera en production avec le nouveau
workflow (comportement identique à aujourd'hui), ce qui valide au passage
le chemin production du nouveau pipeline.

### Secrets et variable staging à créer

GitHub → dépôt → Settings → Secrets and variables → Actions.

**Variable** (onglet Variables), à poser seulement quand le site staging
et les secrets ci-dessous existent — avant cela, un tag `staging` lance
les checks mais saute migrations et déploiement staging :

| Nom | Valeur |
|---|---|
| `SAAS_STAGING_DEPLOY_ENABLED` | `true` |

**Secrets indispensables** (le pipeline échoue en les nommant si absents,
sans jamais retomber sur les secrets de production) :

| Secret | Contenu |
|---|---|
| `STAGING_SSH_HOST` | Hôte SSH Alwaysdata du site staging |
| `STAGING_SSH_PORT` | Port SSH (souvent le même compte que la production) |
| `STAGING_SSH_USER` | Utilisateur SSH |
| `STAGING_SSH_PASSWORD` | Mot de passe SSH |
| `STAGING_SSH_TARGET_DIR` | Dossier racine du déploiement staging (distinct de la production) |
| `STAGING_ALWAYSDATA_API_TOKEN` | Jeton API REST Alwaysdata (peut être le même compte, valeur recopiée) |
| `STAGING_ALWAYSDATA_SITE_ID` | Identifiant du site Node staging à redémarrer |
| `STAGING_DATABASE_URL` | MySQL staging `mysql://utilisateur:motdepasse@hote:3306/base` (base distincte) |
| `STAGING_NUXT_PUBLIC_APP_ORIGIN` | Origine publique staging, ex. `https://arduino-block-studio-staging.nicolas-choquet.fr` (sous-domaine suggéré, à choisir par Nicolas) |

**Secrets runtime** (mêmes rôles qu'en production, préfixe `STAGING_`,
valeurs propres au staging ; absents = routes concernées en dégradation
propre, comme en production) :

`STAGING_NUXT_COGNITO_REGION`, `STAGING_NUXT_COGNITO_USER_POOL_ID`,
`STAGING_NUXT_COGNITO_CLIENT_ID`, `STAGING_NUXT_COGNITO_CLIENT_SECRET`,
`STAGING_NUXT_SAAS_OWNER_EMAIL`, `STAGING_NUXT_STRIPE_SECRET_KEY`
(**clé test Stripe uniquement**), `STAGING_NUXT_STRIPE_WEBHOOK_SECRET`
(webhook Stripe pointant sur `<origine staging>/api/stripe/webhook`),
`STAGING_NUXT_STRIPE_PRICE_MAKER_MONTHLY`,
`STAGING_NUXT_STRIPE_PRICE_MAKER_YEARLY`,
`STAGING_NUXT_STRIPE_PRICE_CLASSE_MONTHLY`,
`STAGING_NUXT_STRIPE_PRICE_CLASSE_YEARLY`, `STAGING_NUXT_STRIPE_TRIAL_DAYS`,
`STAGING_NUXT_ABBY_API_KEY` (entreprise Abby de test, ou absent),
`STAGING_NUXT_ABBY_VAT_CODE`, `STAGING_NUXT_ABBY_BASE_URL`.
`STAGING_NUXT_AWS_ACCESS_KEY_ID` / `STAGING_NUXT_AWS_SECRET_ACCESS_KEY`
sont mappés par parité avec la production mais aucun code ne les utilise :
ne pas les créer.

Recommandations d'isolation : base MySQL staging distincte (obligatoire
pour ne pas migrer/écrire dans la production), pool Cognito distinct si
possible (sinon comptes partagés avec la production), Stripe en mode
test avec webhook staging séparé, Abby de test ou absent.

### Côté Alwaysdata (à créer par Nicolas si inexistant)

1. **Site Node staging** distinct du site production, sous-domaine au
   choix (suggestion : `arduino-block-studio-staging.nicolas-choquet.fr`),
   démarrage `.output/server/index.mjs`, dossier de déploiement propre
   (valeur de `STAGING_SSH_TARGET_DIR`).
2. **Base MySQL staging** distincte ; composer `STAGING_DATABASE_URL`.
   Les migrations Drizzle du pipeline s'appliquent à cette base
   uniquement lors d'un déploiement staging (bloquantes, comme en
   production).
3. Noter l'ID du site staging pour `STAGING_ALWAYSDATA_SITE_ID`.

## Contraintes et limites

Tant que Nicolas n'a pas copié le workflow, créé le site staging et posé
les secrets, le staging n'est pas testé de bout en bout et la CI tourne
avec l'ancien workflow (production uniquement). Pousser la branche seule
puis le tag peut partir en production avant l'arrivée du tag : toujours
pousser branche et tag ensemble (`--atomic`).

## Validation

### Après copie

1. Push branche sans tag → job `route` = `production`, déploiement
   production vert (non-régression).
2. `git tag -f staging && git push --atomic origin feat/saas-nuxt4 staging`
   → run branche : `route` = `none` ; run tag : `route` = `staging`,
   migrations sur la base staging, déploiement sur le site staging.
3. Tag quelconque autre que `staging` sur un commit poussé → `route` =
   `none`, aucun déploiement.

## Références

`ci/saas-nuxt4.yml` · `scripts/select-deploy-environment.mjs` ·
[ADR-0034](../docs/adr/0034-deploiement-staging-tag-production-sans-tag.md) ·
[SPEC-78](../docs/specifications/78-deploiement-alwaysdata.md) ·
[Variables d'environnement SaaS](../docs/technique/variables-environnement-saas.md)
