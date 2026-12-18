---
id: "SPEC-78"
titre: "Déploiement Alwaysdata du SaaS Nuxt 4"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-18"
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

Pipeline cible (lot ultérieur, sur la branche SaaS puis sur la branche qui lui
succédera) :

1. Installation des dépendances, typecheck, tests Vitest et Playwright.
2. Build Nuxt 4 produisant le dossier `.output/`.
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

### Environnements staging et production (2026-12-18, ADR-0034)

Demande de Nicolas : « déployer sur l'environnement staging si le commit a
un tag "staging" et "production" si le commit n'a pas de tag ».

```mermaid
flowchart TD
  PUSH[Push branche feat/saas-nuxt4<br/>et/ou tag staging] --> ROUTE[Job route : tags pointant<br/>sur le commit poussé]
  ROUTE -->|tag staging, commit sur la branche| STG[Déploiement staging<br/>environnement GitHub staging, base et site distincts]
  ROUTE -->|branche sans tag| PROD[Déploiement production<br/>comportement historique inchangé]
  ROUTE -->|branche + tag staging| NONE1[Aucun dans ce run<br/>le run tag fait le staging]
  ROUTE -->|autre tag, PR, hors branche| NONE2[Aucun déploiement]
```

- Un push de branche ne transportant pas les tags dans le contexte
  Actions, le workflow se déclenche sur la branche **et** sur le tag
  `staging` ; le job `route` récupère les tags (`git fetch`) et applique
  la règle via `scripts/select-deploy-environment.mjs` (testé en
  unitaire). Pousser branche et tag ensemble
  (`git tag -f staging && git push --atomic origin feat/saas-nuxt4 staging`)
  évite la course où le run branche partirait en production avant
  l'arrivée du tag.
- Tout autre tag sur le commit : aucun déploiement (choix sûr, à valider
  par Nicolas).
- Cibles = **environnements GitHub** `staging` et `production` créés par
  Nicolas. Les jobs migrate et deploy (un seul couple paramétré)
  déclarent l'environnement routé ; mêmes noms de secrets dans chaque
  environnement (`SSH_*`, `ALWAYSDATA_*`, `DATABASE_URL`, `NUXT_*`), sans
  préfixe. Site Alwaysdata et base MySQL distincts par environnement,
  migrations sur la base de l'environnement cible uniquement, `.env`
  généré depuis ses secrets, origine publique
  (`NUXT_PUBLIC_APP_ORIGIN`) exigée depuis l'environnement. Secret
  indispensable absent = échec nommé avant transfert, aucun repli sur
  l'autre environnement — à condition que les secrets de dépôt homonymes
  soient supprimés, GitHub faisant sinon retomber un secret
  d'environnement absent sur le secret de dépôt. Activation unique par
  la variable de dépôt `SAAS_DEPLOY_ENABLED=true` (historique) pour les
  deux environnements ; la règle par tag choisit la cible. Liste exacte
  des secrets par environnement et procédure : `ci/README.md`.
- Le workflow à jour est préparé dans `ci/saas-nuxt4.yml` ; Nicolas le
  copie dans `.github/workflows/saas-nuxt4.yml` (permission `workflows`
  absente côté Muse). Tant que la copie, le site staging, les secrets
  des deux environnements et la suppression des secrets de dépôt ne sont
  pas en place, le staging n'est pas testé de bout en bout.

### Données et règles métier

Noms des secrets GitHub Actions futurs (**noms uniquement, aucune valeur**) :

| Nom | Usage prévu |
|---|---|
| `SSH_HOST` | Hôte SSH Alwaysdata pour scp-action |
| `SSH_USER` | Utilisateur SSH Alwaysdata |
| `SSH_PASSWORD` ou `SSH_KEY` | Authentification SSH (forme à choisir au lot déploiement) |
| `SSH_PORT` | Port SSH si différent du port par défaut |
| `SSH_TARGET_DIR` | Dossier racine du déploiement sur le site dédié |
| `ALWAYSDATA_API_TOKEN` | Jeton de l'API REST Alwaysdata (redémarrage du site) |
| `ALWAYSDATA_SITE_ID` | Identifiant du site Node dédié à redémarrer |
| `DATABASE_URL` | Connexion MySQL Alwaysdata (Drizzle) |
| `COGNITO_REGION` | Région du user pool (`eu-west-3`) |
| `COGNITO_USER_POOL_ID` | Identifiant du user pool Cognito |
| `COGNITO_CLIENT_ID` | Identifiant du client applicatif Cognito |
| `COGNITO_CLIENT_SECRET` | Secret du client Cognito, si le client en a un |
| `STRIPE_SECRET_KEY` | Clé secrète Stripe (mode test d'abord) |
| `STRIPE_PUBLISHABLE_KEY` | Clé publiable Stripe (mode test d'abord) |
| `STRIPE_WEBHOOK_SECRET` | Secret de signature des webhooks Stripe |
| `ABBY_API_KEY` | Clé Bearer de l'API REST Abby |
| `APP_ORIGIN` | Origine publique de l'application (retours Checkout/portail, liens email) |

- Cette liste est le contrat de nommage du lot déploiement ; elle peut être
  complétée alors, mais aucun nom ne doit changer sans mettre cette spec à jour.
- Les variables runtime vivent uniquement dans les secrets GitHub Actions ;
  le fichier `.env` généré n'est ni committé, ni affiché dans les
  journaux du pipeline (noms seulement), et ses permissions serveur sont
  restreintes. Le fichier `.env` est réservé au développement local.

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
[ADR-0034 — Staging par tag, production sans tag](../adr/0034-deploiement-staging-tag-production-sans-tag.md) ·
`ci/README.md` (copie du workflow, environnements et secrets)
