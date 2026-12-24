---
id: "SPEC-86"
titre: "Synchronisation rôle d'administration et groupe Cognito du même nom"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-19"
---

# Synchronisation rôle d'administration et groupe Cognito du même nom

## Contexte

Demande Nicolas du 2026-12-19 : « Quand tu met ou enlève un rôle a un
utilisateur, il faut le mettre dans le groupe portant le même nom dans
cognito ».

État constaté avant cette évolution : la désignation/révocation
(`POST`/`DELETE /api/admin/admins`) ne modifiait que la base, avec une
note manuelle « Pensez à ajouter aussi l'utilisateur au groupe Cognito
correspondant ». Or l'accès administration exige déjà les deux
(`server/utils/session.ts`) : rôle désigné en base **et** groupe
Cognito du JWT (`cognito:groups`) donnant le même rôle, TOTP
obligatoire. Sans synchronisation, un rôle attribué dans
l'application restait sans effet tant que le groupe n'était pas
modifié à la main dans la console AWS — et une révocation base seule
laissait le groupe en place.

Les variables `NUXT_AWS_ACCESS_KEY_ID` / `NUXT_AWS_SECRET_ACCESS_KEY`
étaient lues en configuration mais utilisées par aucun code, et
volontairement exclues des pipelines de déploiement. Elles deviennent
ici nécessaires : ajouter/retirer un utilisateur d'un groupe est une
API d'administration Cognito, qui exige des identifiants AWS signés
SigV4 (contrairement aux API publiques d'authentification
ClientId + SecretHash de `server/utils/cognito.ts`). Décision :
[ADR-0043](../adr/0043-synchronisation-roles-groupes-cognito-sigv4.md).

## Objectifs

- Attribuer un rôle ajoute l'utilisateur au groupe Cognito portant le
  même nom ; retirer le rôle l'en retire ; changer de rôle ajoute au
  nouveau groupe et retire des anciens.
- Groupe créé automatiquement s'il est absent (le groupe
  `super-admin-readonly` n'a plus à être créé à la main).
- Cohérence base/Cognito en cas d'échec partiel : jamais de
  divergence silencieuse, message clair, audit, réparation par
  réessai idempotent.
- Signature AWS SigV4 sans SDK lourd, secrets jamais journalisés.
- Droits AWS minimaux et documentés, variables exactes nommées.

## Description

### Correspondance rôle → groupe

| Rôle base | Groupe Cognito |
|---|---|
| `super_admin` | `super-admin` |
| `super_admin_readonly` | `super-admin-readonly` |
| `support` | `support` |
| `finance` | `finance` |
| `proprietaire` | aucun (désignation base / `NUXT_SAAS_OWNER_EMAIL`, non révocable) |

Source unique : `ROLE_TO_COGNITO_GROUP` dans
`shared/saas/permissions.ts` (inverse de `COGNITO_GROUPS`).

### Comportement

```mermaid
sequenceDiagram
  participant UI as Administration rôles
  participant API as POST/DELETE /api/admin/admins
  participant Sync as adminRoleSync
  participant Cog as Cognito admin SigV4
  participant DB as Base (super_admins, audit_log)
  UI->>API: désigner (userId, role) / révoquer (userId)
  API->>Sync: propriétaire uniquement (designate_admin) + TOTP
  alt Désignation / changement
    Sync->>Cog: CreateGroup si absent (GroupExists = OK)
    Sync->>Cog: AdminAddUserToGroup (sub, repli email)
    Sync->>DB: designateAdmin
    Sync->>Cog: AdminRemoveUserFromGroup autres groupes de rôle
  else Révocation
    Sync->>Cog: AdminRemoveUserFromGroup tous groupes de rôle
    Sync->>DB: revokeAdmin
  end
  Sync->>DB: audit admin.designate / admin.revoke / admin.cognito_sync_failed
  Sync-->>UI: note explicite (groupe, créé, retraits, avertissements)
```

- Ordre Cognito d'abord, base ensuite (même règle que la
  synchronisation Stripe des codes promo) : un échec Cognito laisse la
  base inchangée ; un échec base après ajout déclenche le retrait
  compensatoire du groupe ; un échec base après retrait (révocation)
  laisse l'accès déjà fermé côté groupe. Chaque issue est journalisée
  (`admin.designate`, `admin.revoke`, `admin.cognito_sync_failed` avec
  étape `configuration`/`cognito`/`base`, groupe, erreur sanitisée,
  jamais de secret).
- Retrait des anciens groupes en échec après un changement de rôle :
  rôle effectif, avertissement explicite dans la note et l'audit ;
  redésigner le même rôle répare (idempotent). Un ancien groupe
  prioritaire peut entre-temps faire refuser l'accès administration
  (divergence groupe/base refusée par `session.ts`).
- Idempotence : groupe déjà existant, membre déjà présent, groupe
  absent à la révocation, utilisateur absent du pool à la révocation
  (avertissement) sont des succès.
- Nom d'utilisateur Cognito : le `sub` d'abord (pool « email comme
  attribut de connexion », où le Username réel est le sub et les alias
  ne sont pas résolus par les API admin), repli sur l'email si le sub
  est inconnu (Username = email).
- Identifiants AWS absents (hors mode dev) : refus **avant** tout
  changement, HTTP 503 nommant `NUXT_AWS_ACCESS_KEY_ID` et
  `NUXT_AWS_SECRET_ACCESS_KEY`, audit `admin.cognito_sync_failed`
  étape `configuration`. Jamais de désignation base seule silencieuse.
- Effet à la prochaine connexion ou au renouvellement de session de la
  personne (`cognito:groups` est porté par le jeton d'identité) ; la
  note de succès le dit.
- Mode dev (`NUXT_AUTH_DEV_MODE=true`) : même contrat sur le magasin
  mémoire local (`devSyncRoleGroups`), sans identifiants AWS.
- Interface « Super admins & rôles » : groupe Cognito du même nom
  affiché par administrateur, note serveur affichée telle quelle,
  règle de synchronisation expliquée, section plate (jamais de cartes
  imbriquées).

### Données et règles métier

Aucune migration : `super_admins` et `audit_log` existants suffisent.
Seul le propriétaire désigne/révoque (capacité `designate_admin`,
matrice ADR-0029), TOTP obligatoire, Super admin Readonly refusé en
écriture par construction. Cible introuvable : 404 (avant, une
désignation sur un identifiant inconnu n'était pas vérifiée).

### Droits AWS requis (à configurer par Nicolas)

Un utilisateur IAM dédié **par environnement** (staging et production
ont des pools distincts), politique minimale limitée au pool de
l'environnement :

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Sid": "ArduinoBlockStudioRoleGroups",
    "Effect": "Allow",
    "Action": [
      "cognito-idp:CreateGroup",
      "cognito-idp:AdminAddUserToGroup",
      "cognito-idp:AdminRemoveUserFromGroup"
    ],
    "Resource": "arn:aws:cognito-idp:<région du pool>:<compte>:userpool/<pool de l'environnement>"
  }]
}
```

La région de l'ARN est celle du pool de l'environnement — le préfixe
de son identifiant (`NUXT_COGNITO_USER_POOL_ID`), pas une valeur à
copier d'un exemple : la production confirmée le 2026-12-17 est en
`eu-north-1`, alors que le défaut de configuration du code est
`eu-west-3`. Variables exactes, secrets d'environnement GitHub du même nom dans
`staging` et `production` (valeurs de l'utilisateur IAM de chaque
environnement), retranscrites dans `.env` par les pipelines préparés
dans `ci/deploy-staging.yml` / `ci/deploy-production.yml` (à copier
dans `.github/workflows/`, permission `workflows` absente côté
Muse) : `NUXT_AWS_ACCESS_KEY_ID`, `NUXT_AWS_SECRET_ACCESS_KEY`. La
région et le pool réutilisent `NUXT_COGNITO_REGION` /
`NUXT_COGNITO_USER_POOL_ID`. Liste blanche runtime déjà en place
(`server/utils/runtimeEnv.ts`, `scripts/generate-runtime-env.mjs`).
Sans ces secrets, le déploiement n'est pas bloqué ; seules la
désignation et la révocation répondent 503 explicite.

### Erreurs et cas limites

- Droits IAM insuffisants, clé refusée, signature refusée,
  utilisateur absent du pool, limite Cognito : message français clair
  (`cognitoAdminErrorFr`), détail AWS sanitisé dans les logs serveur
  `cognito.error` (opération, statut, code, message sanitisé — jamais
  l'en-tête Authorization, le corps, la clé ou un email).
- Propriétaire : désigner/révoquer ne touche aucun groupe, note
  explicite ; révocation refusée comme avant.

## Contraintes et limites

- Aucun SDK AWS ajouté : signature SigV4 maison
  (`server/utils/cognitoAdmin.ts`, fonction pure testée), cohérente
  avec le client Cognito JSON sans SDK existant.
- L'appartenance réelle au groupe n'est pas relue à l'affichage (pas
  de permission `AdminListGroupsForUser` demandée) : l'interface
  affiche le groupe du même nom synchronisé à la désignation, l'audit
  fait foi des synchronisations et échecs.
- Non vérifié contre un pool AWS réel : aucun identifiant AWS n'est
  disponible côté Muse. Prouvé par Cognito simulé (unitaire),
  composant et e2e mode dev ; le premier usage réel suppose les
  secrets IAM posés par Nicolas et les workflows copiés.

## Validation

- `tests/unit/saasRoleCognitoSync.test.ts` (12 cas, Cognito simulé :
  correspondance, SigV4, création de groupe, idempotence, échecs
  Cognito/base, compensation, changement de rôle partiel, révocation,
  configuration absente, repli sub→email, mode dev).
- `tests/components/saasAdminRoles.test.ts` (3 cas).
- `tests/e2e/saasSmoke.spec.ts` E2E-SAAS-43 (désignation, changement,
  révocation, audit, capture jointe au rapport Playwright).
- `tests/unit/saasDeployPipelines.test.ts` : 23 secrets exacts dont
  `NUXT_AWS_*` mappés dans les deux pipelines préparés.

## Références

[ADR-0043](../adr/0043-synchronisation-roles-groupes-cognito-sigv4.md) ·
[ADR-0029](../adr/0029-separation-dashboard-client-super-admin.md) ·
[Variables d'environnement](../technique/variables-environnement-saas.md) ·
`server/utils/adminRoleSync.ts` · `server/utils/cognitoAdmin.ts` ·
`shared/saas/permissions.ts`
