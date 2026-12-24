---
id: "UNIT-SAAS-ROLES-08"
titre: "Exigence de test — révocation retire tous les groupes de rôle puis la base, groupe absent idempotent"
type: specification
statut: implémenté
mise_a_jour: 2026-12-19
---

# Exigence de test — révocation retire tous les groupes de rôle puis la base, groupe absent idempotent

## Contexte

SPEC-86 (demande Nicolas 2026-12-19) : attribuer ou retirer un rôle
d'administration synchronise le groupe Cognito portant le même nom,
Cognito d'abord, base ensuite, échecs partiels explicites et audités
(ADR-0043).

## Objectifs

Valider automatiquement : révocation retire tous les groupes de rôle puis la base, groupe absent idempotent.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasRoleCognitoSync.test.ts`](../../tests/unit/saasRoleCognitoSync.test.ts)
- Nom / identification : `révocation retire tous les groupes de rôle puis la base, groupe absent idempotent`
- Résultat attendu : Retrait des quatre groupes de rôle (groupe absent = succès), base ensuite, note et audit admin.revoke.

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
