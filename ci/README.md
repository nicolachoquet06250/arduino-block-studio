---
id: "CI-SAAS-README"
titre: "Pipelines SaaS — copie des workflows, déploiements manuels staging/production"
type: "technique"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Pipelines SaaS — copie des workflows et déploiements manuels

## Contexte

L'accès GitHub de Muse n'a pas la permission `workflows` : les workflows
à jour sont préparés ici, dans `ci/`, et **Nicolas les copie** dans
`.github/workflows/`. Tant que la copie n'est pas faite, la CI tourne avec
l'ancien workflow `.github/workflows/saas-nuxt4.yml`, qui peut encore
déployer automatiquement en production sur push (voir « Copie » ci-dessous).

Décision de Nicolas le 2026-12-18 : « je vais changer de technique de
déploiement : 2 pipelines à lancer manuellement ! une utilisant
l'environnement staging et l'autre production » (ADR-0034 amendé). Le
routage par tag `staging` est abandonné.

## Objectifs

| Pipeline | Fichier préparé | Déclenchement | Environnement GitHub | Déploiement |
|---|---|---|---|---|
| SaaS Nuxt 4 (branche `feat/saas-nuxt4`) | `ci/saas-nuxt4.yml` | push + pull request sur `feat/saas-nuxt4` | aucun | **aucun** (checks + e2e seulement) |
| **Déployer staging** | `ci/deploy-staging.yml` | **manuel uniquement** (`workflow_dispatch`) | `staging` | staging |
| **Déployer production** | `ci/deploy-production.yml` | **manuel uniquement** (`workflow_dispatch`) | `production` | production |

Aucun push, aucun tag, aucune pull request ne déploie. Déployer est un
geste explicite : onglet **Actions** → « Déployer staging » ou
« Déployer production » → **Run workflow** → branche `feat/saas-nuxt4`.
Lancé depuis une autre branche, le pipeline échoue en le nommant.

Chaque pipeline manuel enchaîne : checks (agents, exigences, typecheck,
unitaires, composants, couverture, build Nuxt vérifié) → e2e Playwright →
migrations Drizzle sur la base de son environnement (bloquantes) →
déploiement Alwaysdata (`.env` généré depuis les secrets de
l'environnement, scp `.output` + `.env`, chmod 600 serveur, redémarrage
via l'API Alwaysdata). Une migration en échec bloque le déploiement.

Les deux pipelines manuels sont dupliqués à dessein (identiques au nom de
l'environnement près, symétrie vérifiée par
`tests/unit/saasDeployPipelines.test.ts`) : un workflow réutilisable
(`workflow_call`) a été écarté car les secrets et variables
d'environnement dans un workflow appelé ne sont pas vérifiables localement
et il ajouterait un quatrième fichier à copier à la main. Toute
modification d'un pipeline manuel doit être appliquée à l'autre.

## Description

### Reconstruction de Nuxt en CI

Chaque `npm run build` passe par le script `prebuild` de
[`package.json`](../package.json). Avec `CI=true` ou `CI=1`,
[`clean-nuxt-output.mjs`](clean-nuxt-output.mjs) supprime le dossier
`.output/` du dépôt sur le runner avant la préparation du compilateur et la
compilation Nuxt. Un dossier absent est accepté. Une erreur de suppression
interrompt le build. Le script ne touche ni au fichier `.env` ni au site en ligne.

Après un retour arrière, vérifier le SHA affiché par le job `checks`.
Un build propre reproduit les sources du commit choisi. Le transfert SCP sur
Alwaysdata reste une étape distincte des déploiements manuels.

### Environnements GitHub et secrets (mêmes noms, aucun préfixe)

Dans chaque pipeline manuel, seuls les jobs `migrate` et `deploy`
déclarent l'environnement (`environment: staging` ou
`environment: production`) : seuls ils voient ses secrets et sa variable.
Les jobs `checks` et `e2e`, et tout le pipeline automatique, n'en voient
aucun.

**Activation** : la variable d'environnement `SAAS_DEPLOY_ENABLED=true`,
posée par Nicolas dans `staging` et dans `production`, lue par une étape
« gate » dans chaque job migrate/deploy (les variables d'environnement ne
sont garanties qu'une fois le job démarré dans son environnement, pas dans
le `if:` du job). Gate fermée dans l'environnement cible = migrations et
déploiement sautés, jobs verts, aucun déploiement.

> **⚠ Repli à supprimer — condition du « aucun repli »** : GitHub fait
> retomber un secret absent de l'environnement sur le secret de dépôt
> (ou d'organisation) homonyme. Si d'anciens secrets de dépôt homonymes
> subsistent, un secret retiré ou oublié dans l'environnement `staging`
> utiliserait silencieusement la valeur de production. Les secrets
> doivent donc vivre **uniquement dans les environnements** : supprimer
> les secrets de dépôt homonymes s'il en reste (voir copie ci-dessous).
> Le workflow ne peut pas distinguer la source d'un secret : sans cette
> suppression, le « aucun repli » n'est pas garanti.

**Secrets à poser par Nicolas dans chaque environnement** (liste du
2026-12-18 + `NUXT_GEMINI_API_KEY` du 2026-12-19 +
`NUXT_AWS_ACCESS_KEY_ID` / `NUXT_AWS_SECRET_ACCESS_KEY` du 2026-12-19
SPEC-86, à créer dans les deux environnements ; liste exacte,
identique en `staging` et en `production` — chaque pipeline manuel
n'en référence aucun autre, vérifié par test unitaire) :

`ALWAYSDATA_API_TOKEN`, `ALWAYSDATA_SITE_ID`, `NUXT_ABBY_API_KEY`,
`NUXT_ABBY_BASE_URL`, `NUXT_ABBY_VAT_CODE`, `NUXT_AWS_ACCESS_KEY_ID`,
`NUXT_AWS_SECRET_ACCESS_KEY`, `NUXT_COGNITO_CLIENT_ID`,
`NUXT_COGNITO_CLIENT_SECRET`, `NUXT_COGNITO_REGION`,
`NUXT_COGNITO_USER_POOL_ID`, `NUXT_DATABASE_URL`,
`NUXT_GEMINI_API_KEY`, `NUXT_PUBLIC_APP_ORIGIN`, `NUXT_SAAS_OWNER_EMAIL`,
`NUXT_STRIPE_SECRET_KEY`, `NUXT_STRIPE_TRIAL_DAYS`,
`NUXT_STRIPE_WEBHOOK_SECRET`, `SSH_HOST`, `SSH_PASSWORD`, `SSH_PORT`,
`SSH_TARGET_DIR`, `SSH_USER`.

Variable d'environnement (les deux environnements) :
`SAAS_DEPLOY_ENABLED=true`.

Aucun Price ID Stripe en secret : les prix se sélectionnent en
administration et sont persistés en base (ADR-0033). `NUXT_AWS_ACCESS_KEY_ID` / `NUXT_AWS_SECRET_ACCESS_KEY` (SPEC-86, synchronisation rôle ↔ groupe Cognito, IAM limité aux groupes du pool).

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
> quelles de la production, « Déployer staging » déploierait sur le site
> et la base de production.

Recommandations d'isolation staging : base MySQL distincte (obligatoire
pour ne pas migrer/écrire dans la production), pool Cognito distinct si
possible (sinon comptes partagés avec la production), Stripe en mode
test avec webhook staging séparé, Abby de test ou absent.

**Règles de protection des environnements** : vérifier dans Settings →
Environments que ni `staging` ni `production` n'exigent d'approbation
manuelle (sinon chaque déploiement attendra un clic) et qu'aucune
restriction « Deployment branches and tags » n'exclut la branche
`feat/saas-nuxt4`.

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

### Copie des workflows par Nicolas (exacte, dans cet ordre)

> **⚠ Avant la copie, l'ancien workflow déploie encore** : tant que
> `.github/workflows/saas-nuxt4.yml` n'est pas remplacé, tout push sur
> `feat/saas-nuxt4` — y compris le push du commit qui prépare ces
> pipelines — déclenche l'ancien workflow automatique, qui peut déployer
> en production (selon sa gate `SAAS_DEPLOY_ENABLED` de dépôt). Après la
> copie, plus aucun push ne déploie.

Les secrets et la variable sont déjà posés dans les deux
environnements ; il reste :

1. Vérifier les règles de protection des deux environnements
   (ci-dessus) et que les valeurs staging diffèrent de la production
   là où la cible change (encadré « Valeurs » ci-dessus).
2. Depuis un clone à jour de la branche `feat/saas-nuxt4`, copier les
   trois workflows préparés :

```bash
git checkout feat/saas-nuxt4
git pull
cp ci/saas-nuxt4.yml .github/workflows/saas-nuxt4.yml
cp ci/deploy-staging.yml .github/workflows/deploy-staging.yml
cp ci/deploy-production.yml .github/workflows/deploy-production.yml
git add .github/workflows/saas-nuxt4.yml .github/workflows/deploy-staging.yml .github/workflows/deploy-production.yml
git commit -m "ci(saas): pipelines manuels Déployer staging/production, automatique checks-only (ADR-0034 amendé)"
git push origin feat/saas-nuxt4
```

Ce push ne déploie rien : le nouveau pipeline automatique ne fait que
les checks et les e2e. Les deux pipelines manuels apparaissent dans
l'onglet Actions (« Déployer staging », « Déployer production »).

3. **Supprimer les secrets de dépôt homonymes s'il en reste**
   (Settings → Secrets and variables → Actions → Secrets), pour
   supprimer tout repli staging → production. À faire après l'étape 2 :
   l'ancien workflow, remplacé à l'étape 2, lisait encore les secrets de
   dépôt ; les pipelines manuels lisent ceux des environnements. Ne pas
   supprimer la variable de dépôt `SAAS_DEPLOY_ENABLED` avant l'étape 2
   si elle sert encore à l'ancien workflow ; après, seule la variable de
   chaque environnement compte.
4. Lancer « Déployer staging » (Actions → Déployer staging → Run
   workflow → branche `feat/saas-nuxt4`) et vérifier migrations +
   déploiement sur le site staging, puis « Déployer production » de la
   même façon. Si un secret indispensable manque dans l'environnement,
   le job échoue en le nommant et l'ancienne version reste en ligne :
   corriger puis relancer le pipeline manuel.

## Contraintes et limites

Tant que Nicolas n'a pas copié les trois workflows, l'ancien workflow
automatique reste actif et peut déployer en production sur push ; les
pipelines manuels n'existent pas encore dans l'onglet Actions. Tant que
les éventuels secrets de dépôt homonymes ne sont pas supprimés, un secret
staging absent retomberait sur la valeur de production (repli GitHub) :
les workflows seuls ne peuvent pas l'empêcher. Les valeurs des secrets
d'environnement ne sont pas vérifiables par Muse.

## Validation

### Après copie

1. Push sur `feat/saas-nuxt4` → pipeline « SaaS Nuxt 4 » : jobs checks et
   e2e seulement, aucun déploiement, aucun environnement.
2. Actions → « Déployer staging » → Run workflow (branche
   `feat/saas-nuxt4`) → checks, e2e, migrations sur la base staging,
   déploiement sur le site staging, environnement `staging` affiché sur
   les jobs migrate/deploy.
3. Actions → « Déployer production » → Run workflow (branche
   `feat/saas-nuxt4`) → même enchaînement sur l'environnement
   `production`, site et base de production.
4. Lancement depuis une autre branche → échec nommé dès le job checks,
   aucun déploiement.

La structure des trois workflows préparés (déclencheurs, environnements,
ensemble exact des 20 secrets, absence de déploiement dans l'automatique,
symétrie des deux manuels) est vérifiée par
`tests/unit/saasDeployPipelines.test.ts`, qui lit `ci/` et passe donc
avant comme après la copie.

## Références

`ci/saas-nuxt4.yml` · `ci/deploy-staging.yml` · `ci/deploy-production.yml` ·
[ADR-0034](../docs/adr/0034-deploiement-staging-tag-production-sans-tag.md) ·
[SPEC-78](../docs/specifications/78-deploiement-alwaysdata.md) ·
[Variables d'environnement SaaS](../docs/technique/variables-environnement-saas.md)
