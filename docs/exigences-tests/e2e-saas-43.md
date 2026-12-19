---
id: "E2E-SAAS-43"
titre: "Exigence de test — E2E-SAAS-43: désignation, changement et révocation de rôle synchronisent le groupe Cognito du même nom"
type: specification
statut: implémenté
mise_a_jour: 2026-12-19
---

# Exigence de test — E2E-SAAS-43: désignation, changement et révocation de rôle synchronisent le groupe Cognito du même nom

## Contexte

SPEC-86 (demande Nicolas 2026-12-19) : attribuer ou retirer un rôle
d'administration synchronise le groupe Cognito portant le même nom,
Cognito d'abord, base ensuite, échecs partiels explicites et audités
(ADR-0043).

## Objectifs

Valider automatiquement : E2E-SAAS-43: désignation, changement et révocation de rôle synchronisent le groupe Cognito du même nom.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-43: désignation, changement et révocation de rôle synchronisent le groupe Cognito du même nom`
- Résultat attendu : Compte frais désigné support (groupe support), changé finance (retrait support), révoqué (retrait finance, rôle disparu), audit designate/revoke, UI rôles et capture jointe.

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
