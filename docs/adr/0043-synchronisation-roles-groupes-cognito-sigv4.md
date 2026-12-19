---
id: "ADR-0043"
titre: "Synchronisation rôle/groupe Cognito par API admin SigV4 sans SDK, Cognito d'abord"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-19"
---

# Synchronisation rôle/groupe Cognito par API admin SigV4 sans SDK, Cognito d'abord

## Contexte

Demande Nicolas du 2026-12-19 : « Quand tu met ou enlève un rôle a un
utilisateur, il faut le mettre dans le groupe portant le même nom dans
cognito ». Avant : désignation/révocation base seule + note manuelle,
alors que l'accès administration exige rôle base et groupe Cognito
identiques (ADR-0029, `server/utils/session.ts`). Les variables
`NUXT_AWS_*` existaient en configuration sans aucun code les
utilisant ; la consigne permanente était de ne jamais faire créer à
Nicolas des identifiants qu'aucun code n'utilise. La synchronisation
demandée est précisément le code qui les utilise : les API
d'administration Cognito (`CreateGroup`, `AdminAddUserToGroup`,
`AdminRemoveUserFromGroup`) exigent des identifiants AWS signés
SigV4, les API publiques ClientId + SecretHash ne le permettent pas.
Spécification : [SPEC-86](../specifications/86-synchronisation-roles-groupes-cognito.md).

## Objectifs

- Un seul geste dans l'administration aligne base et groupe Cognito.
- Aucune divergence silencieuse en cas d'échec partiel.
- Droits AWS minimaux, par environnement, secrets jamais journalisés.
- Pas de dépendance lourde pour trois opérations JSON.

## Description

### Décision constatée

1. **API admin Cognito signée SigV4 maison, sans SDK**
   (`server/utils/cognitoAdmin.ts`) : signature pure et testée,
   service `cognito-idp`, en-têtes `content-type;host;x-amz-date;
   x-amz-target`. Cohérent avec le client Cognito JSON sans SDK
   existant. Identifiants `NUXT_AWS_ACCESS_KEY_ID` /
   `NUXT_AWS_SECRET_ACCESS_KEY`, utilisateur IAM dédié par
   environnement limité à `cognito-idp:CreateGroup`,
   `AdminAddUserToGroup`, `AdminRemoveUserFromGroup` sur l'ARN du
   pool de l'environnement. Les pipelines préparés dans `ci/`
   mappent ces deux secrets vers le `.env` runtime (liste blanche
   déjà en place) ; Nicolas copie les workflows et pose les secrets.
2. **Cognito d'abord, base ensuite** (`server/utils/adminRoleSync.ts`),
   comme la synchronisation Stripe des codes promo : échec Cognito =
   base inchangée ; échec base après ajout = retrait compensatoire ;
   échec base après retrait = accès déjà fermé côté groupe ; retrait
   des anciens groupes en échec = avertissement explicite, réparation
   par redésignation idempotente. Toute issue est auditée
   (`admin.cognito_sync_failed` inclus).
3. **Refus si identifiants AWS absents** (hors mode dev) : 503 nommant
   les variables, avant tout changement. La désignation base seule
   silencieuse — l'ancien comportement — est supprimée, car elle
   recréait exactement la divergence que la demande élimine.
4. **Groupe créé si absent** à la désignation : le groupe
   `super-admin-readonly` n'exige plus de création manuelle dans les
   pools (elle reste possible, `GroupExists` est un succès).
5. Propriétaire hors synchronisation (aucun groupe, non révocable) ;
   effet à la prochaine connexion/renouvellement de session, dit dans
   la note de succès.

### Conséquences

- Nicolas doit créer un utilisateur IAM par environnement avec la
  politique minimale de SPEC-86, poser les deux secrets dans chaque
  environnement GitHub, copier `ci/deploy-*.yml` dans
  `.github/workflows/`, puis relancer le pipeline manuel. Sans cela,
  désignation/révocation répondent 503 explicite (déploiement non
  bloqué, reste de l'administration inchangé).
- Les mentions « aucun `NUXT_AWS_*`, aucun code ne l'utilise »
  (SPEC-78, ADR-0034, variables d'environnement, `ci/README.md`,
  exigence UNIT-SAAS-DEPLOY-04) sont amendées : 23 secrets exacts par
  environnement.
- Non prouvé contre un pool AWS réel (aucun identifiant côté Muse) :
  Cognito simulé en unitaire, mode dev en e2e. Le premier usage réel
  après configuration fait foi.

### Autres options

- **SDK AWS officiel** : rejeté, dépendance lourde pour trois appels
  JSON, contraire au client sans SDK existant.
- **Base d'abord, Cognito ensuite** : rejeté, un échec Cognito après
  écriture base accorderait un rôle base sans groupe (accès refusé
  mais divergence) ou laisserait un groupe après révocation base.
- **Continuer base seule si AWS absent** : rejeté, divergence
  silencieuse contraire à la demande ; le refus nommé est réparable
  par la seule configuration.
- **Relire l'appartenance au groupe à l'affichage**
  (`AdminListGroupsForUser`) : rejeté pour l'instant, permission IAM
  supplémentaire ; l'audit trace les synchronisations.

## Contraintes et limites

Signature SigV4 à maintenir si AWS change le service (stable depuis
des années) ; horloge serveur supposée correcte (Alwaysdata, NTP).
Aucun secret journalisé : logs `cognito.error` sanitisés existants.

## Validation

`tests/unit/saasRoleCognitoSync.test.ts`,
`tests/components/saasAdminRoles.test.ts`, E2E-SAAS-43,
`tests/unit/saasDeployPipelines.test.ts` (23 secrets).

## Références

[SPEC-86](../specifications/86-synchronisation-roles-groupes-cognito.md) ·
[ADR-0029](0029-separation-dashboard-client-super-admin.md) ·
[ADR-0034](0034-deploiement-staging-tag-production-sans-tag.md) ·
`server/utils/cognitoAdmin.ts` · `server/utils/adminRoleSync.ts`
