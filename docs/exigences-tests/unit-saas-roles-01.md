---
id: "UNIT-SAAS-ROLES-01"
titre: "Exigence de test — chaque rôle assignable correspond au groupe Cognito du même nom"
type: specification
statut: implémenté
mise_a_jour: 2026-12-19
---

# Exigence de test — chaque rôle assignable correspond au groupe Cognito du même nom

## Contexte

SPEC-86 (demande Nicolas 2026-12-19) : attribuer ou retirer un rôle
d'administration synchronise le groupe Cognito portant le même nom,
Cognito d'abord, base ensuite, échecs partiels explicites et audités
(ADR-0043).

## Objectifs

Valider automatiquement : chaque rôle assignable correspond au groupe Cognito du même nom.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasRoleCognitoSync.test.ts`](../../tests/unit/saasRoleCognitoSync.test.ts)
- Nom / identification : `chaque rôle assignable correspond au groupe Cognito du même nom`
- Résultat attendu : super_admin→super-admin, super_admin_readonly→super-admin-readonly, support→support, finance→finance, propriétaire sans groupe ; aller-retour groupe→rôle identique.

## Contraintes et limites

Cognito simulé (fetch mocké, dépendances injectées) ou mode dev local :
aucun appel AWS réel, aucun secret réel. Le comportement contre un pool
AWS réel suppose les identifiants IAM posés par Nicolas (SPEC-86).

## Validation

Exécuter `npm run test:unit`, `npm run test:components` ou
`npm run test:e2e` selon la suite du fichier de test.

## Références

[`SPEC-86`](../specifications/86-synchronisation-roles-groupes-cognito.md) ·
[`ADR-0043`](../adr/0043-synchronisation-roles-groupes-cognito-sigv4.md) ·
[Index des exigences](README.md)
