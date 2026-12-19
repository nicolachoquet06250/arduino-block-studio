---
id: "UNIT-SAAS-ROLES-02"
titre: "Exigence de test — signature SigV4 cognito-idp déterministe sans secret exposé"
type: specification
statut: implémenté
mise_a_jour: 2026-12-19
---

# Exigence de test — signature SigV4 cognito-idp déterministe sans secret exposé

## Contexte

SPEC-86 (demande Nicolas 2026-12-19) : attribuer ou retirer un rôle
d'administration synchronise le groupe Cognito portant le même nom,
Cognito d'abord, base ensuite, échecs partiels explicites et audités
(ADR-0043).

## Objectifs

Valider automatiquement : signature SigV4 cognito-idp déterministe sans secret exposé.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasRoleCognitoSync.test.ts`](../../tests/unit/saasRoleCognitoSync.test.ts)
- Nom / identification : `signature SigV4 cognito-idp déterministe sans secret exposé`
- Résultat attendu : En-tête Authorization AWS4-HMAC-SHA256, scope date/région/cognito-idp, signature 64 hex déterministe à entrée égale, différente si le corps change, secret absent des en-têtes.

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
