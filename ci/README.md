---
id: "CI-SAAS-README"
titre: "Pipeline SaaS — copie du workflow et environnements GitHub staging/production"
type: "technique"
statut: "implémenté"
mise_a_jour: "2026-12-18"
---

# Pipeline SaaS — copie du workflow et environnements GitHub

## Contexte

L'accès GitHub de Muse n'a pas la permission `workflows` : le workflow à
jour est préparé ici, dans `ci/saas-nuxt4.yml`, et **Nicolas le copie**
dans `.github/workflows/saas-nuxt4.yml`. Tant que la copie n'est pas faite,
la CI tourne avec l'ancien workflow (production uniquement, inchangé).

## Objectifs

Routage par tag (ADR-0034) : staging si tag `staging`, production sans
tag, aucun déploiement pour tout autre tag. Les cibles sont les
**environnements GitHub** `staging` et `production` créés par Nicolas :
mêmes noms de secrets dans chaque environnement, aucun préfixe.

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

### Environnements GitHub et secrets (mêmes noms, aucun préfixe)

Les jobs `migrate` et `deploy` déclarent
`environment: ${{ needs.route.outputs.environment }}` — donc
`environment: staging` pour un commit tagué `staging`,
`environment: production` sans tag. Un seul couple de jobs paramétré,
pas de duplication. Les secrets d'environnement n'étant accessibles
qu'aux jobs qui déclarent l'environnement, `route`, `checks` et `e2e`
n'en voient aucun.

**Activation** : la variable d'environnement `SAAS_DEPLOY_ENABLED=true`,
posée par Nicolas dans `staging` et dans `production`, lue par une étape
« gate » dans chaque job (les variables d'environnement ne sont
garanties qu'une fois le job démarré dans son environnement, pas dans
le `if:` du job). Gate fermée dans l'environnement cible = migrations
et déploiement sautés, jobs verts. La règle par tag choisit la cible ;
pas de variable staging séparée.

> **⚠ Repli à supprimer — condition du « aucun repli »** : GitHub fait
> retomber un secret absent de l'environnement sur le secret de dépôt
> (ou d'organisation) homonyme. Si d'anciens secrets de dépôt homonymes
> subsistent, un secret retiré ou oublié dans l'environnement `staging`
> utiliserait silencieusement la valeur de production. Les secrets
> doivent donc vivre **uniquement dans les environnements** : supprimer
> les secrets de dépôt homonymes s'il en reste (voir copie ci-dessous).
> Le workflow ne peut pas distinguer la source d'un secret : sans cette
> suppression, le « aucun repli » n'est pas garanti.

**Secrets posés par Nicolas dans chaque environnement** (2026-12-18,
liste exacte, identique en `staging` et en `production` — le workflow
n'en référence aucun autre, vérifié par test unitaire) :

`ALWAYSDATA_API_TOKEN`, `ALWAYSDATA_SITE_ID`, `NUXT_ABBY_API_KEY`,
`NUXT_ABBY_BASE_URL`, `NUXT_ABBY_VAT_CODE`, `NUXT_COGNITO_CLIENT_ID`,
`NUXT_COGNITO_CLIENT_SECRET`, `NUXT_COGNITO_REGION`,
`NUXT_COGNITO_USER_POOL_ID`, `NUXT_DATABASE_URL`,
`NUXT_PUBLIC_APP_ORIGIN`, `NUXT_SAAS_OWNER_EMAIL`,
`NUXT_STRIPE_SECRET_KEY`, `NUXT_STRIPE_TRIAL_DAYS`,
`NUXT_STRIPE_WEBHOOK_SECRET`, `SSH_HOST`, `SSH_PASSWORD`, `SSH_PORT`,
`SSH_TARGET_DIR`, `SSH_USER`.

Variable d'environnement (les deux environnements) :
`SAAS_DEPLOY_ENABLED=true`.

Aucun Price ID Stripe en secret : les prix se sélectionnent en
administration et sont persistés en base (ADR-0033). Aucun `NUXT_AWS_*` :
aucun code ne l'utilise.

Indispensables — absents, le déploiement de l'environnement cible
échoue en les nommant, avant tout transfert : `SSH_HOST`, `SSH_USER`,
`SSH_PASSWORD`, `SSH_TARGET_DIR`, `ALWAYSDATA_API_TOKEN`,
`ALWAYSDATA_SITE_ID`, `NUXT_DATABASE_URL` (migrations et runtime),
`NUXT_PUBLIC_APP_ORIGIN` (origine de l'environnement cible ; en staging,
jamais le défaut production). Les autres secrets posés alimentent le
`.env` runtime ; absents, routes concernées en dégradation propre.

> **Valeurs** : les noms sont identiques entre environnements, mais les
> valeurs staging doivent différer de la production là où la cible
> change — au minimum `SSH_TARGET_DIR`, `ALWAYSDATA_SITE_ID`,
> `NUXT_DATABASE_URL`, `NUXT_PUBLIC_APP_ORIGIN`,
> `NUXT_STRIPE_WEBHOOK_SECRET` (webhook sur l'origine staging) et
> `NUXT_STRIPE_SECRET_KEY` (clé test en staging). Muse ne peut pas
> vérifier les valeurs : si les valeurs staging étaient copiées telles
> quelles de la production, un tag `staging` déploierait sur le site et
> la base de production.

Recommandations d'isolation staging : base MySQL distincte (obligatoire
pour ne pas migrer/écrire dans la production), pool Cognito distinct si
possible (sinon comptes partagés avec la production), Stripe en mode
test avec webhook staging séparé, Abby de test ou absent.

**Règles de protection des environnements** : vérifier dans Settings →
Environments que ni `staging` ni `production` n'exigent d'approbation
manuelle (sinon chaque déploiement attendra un clic) et qu'aucune
restriction « Deployment branches and tags » n'exclut la branche
`feat/saas-nuxt4` ni le tag `staging`.

### Côté Alwaysdata (à créer par Nicolas si inexistant)

1. **Site Node staging** distinct du site production, sous-domaine au
   choix (suggestion : `arduino-block-studio-staging.nicolas-choquet.fr`),
   démarrage `.output/server/index.mjs`, dossier de déploiement propre
   (valeur de `SSH_TARGET_DIR` dans l'environnement `staging`).
2. **Base MySQL staging** distincte ; composer `NUXT_DATABASE_URL` de
   l'environnement `staging`. Les migrations Drizzle du pipeline
   s'appliquent à la base de l'environnement cible uniquement
   (bloquantes, comme en production).
3. Noter l'ID du site staging pour `ALWAYSDATA_SITE_ID` de
   l'environnement `staging`.

### Copie du workflow par Nicolas (exacte, dans cet ordre)

Les secrets et la variable sont déjà posés dans les deux
environnements ; il reste :

1. Vérifier les règles de protection des deux environnements
   (ci-dessus) et que les valeurs staging diffèrent de la production
   là où la cible change (encadré « Valeurs » ci-dessus).
2. **Supprimer les secrets de dépôt homonymes s'il en reste**
   (Settings → Secrets and variables → Actions → Secrets), pour
   supprimer tout repli staging → production. Ne pousser aucun commit
   entre cette suppression et l'étape 3 : l'ancien workflow lit encore
   les secrets de dépôt.
3. Depuis un clone à jour de la branche `feat/saas-nuxt4` :

```bash
git checkout feat/saas-nuxt4
git pull
cp ci/saas-nuxt4.yml .github/workflows/saas-nuxt4.yml
git add .github/workflows/saas-nuxt4.yml
git commit -m "ci(saas): environnements GitHub staging/production, routage par tag (ADR-0034)"
git push origin feat/saas-nuxt4
```

Ce push ne porte pas de tag : il déploie en production avec le nouveau
workflow et les secrets de l'environnement `production` (comportement
identique à aujourd'hui), ce qui valide le chemin production. Si un
secret indispensable manque dans `production`, le job échoue en le
nommant et l'ancienne version reste en ligne : corriger puis
« Re-run jobs ».

## Contraintes et limites

Tant que Nicolas n'a pas supprimé les éventuels secrets de dépôt
homonymes, créé le site staging et copié le workflow, le staging n'est
pas testé de bout en bout et la CI tourne avec l'ancien workflow
(production uniquement, secrets de dépôt). Sans
suppression des secrets de dépôt, un secret staging absent retomberait
sur la valeur de production (repli GitHub) : le workflow seul ne peut
pas l'empêcher. Pousser la branche seule puis le tag peut partir en
production avant l'arrivée du tag : toujours pousser branche et tag
ensemble (`--atomic`).

## Validation

### Après copie

1. Push branche sans tag → job `route` = `production`, jobs migrate et
   deploy sur l'environnement `production`, déploiement vert
   (non-régression).
2. `git tag -f staging && git push --atomic origin feat/saas-nuxt4 staging`
   → run branche : `route` = `none` ; run tag : `route` = `staging`,
   jobs migrate et deploy sur l'environnement `staging`, migrations sur
   la base staging, déploiement sur le site staging.
3. Tag quelconque autre que `staging` sur un commit poussé → `route` =
   `none`, aucun déploiement.

## Références

`ci/saas-nuxt4.yml` · `scripts/select-deploy-environment.mjs` ·
[ADR-0034](../docs/adr/0034-deploiement-staging-tag-production-sans-tag.md) ·
[SPEC-78](../docs/specifications/78-deploiement-alwaysdata.md) ·
[Variables d'environnement SaaS](../docs/technique/variables-environnement-saas.md)
