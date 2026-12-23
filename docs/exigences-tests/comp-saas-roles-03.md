---
id: "COMP-SAAS-ROLES-03"
titre: "Exigence de test — COMP-SAAS-ROLES-03: révocation affiche le retrait du groupe Cognito"
type: specification
statut: implémenté
mise_a_jour: 2026-12-23
---

# Exigence de test — COMP-SAAS-ROLES-03: révocation affiche le retrait du groupe Cognito

## Contexte

SPEC-86 (demande Nicolas 2026-12-19) : attribuer ou retirer un rôle
d'administration synchronise le groupe Cognito portant le même nom,
Cognito d'abord, base ensuite, échecs partiels explicites et audités
(ADR-0043).

## Objectifs

Valider automatiquement : COMP-SAAS-ROLES-03: révocation affiche le retrait du groupe Cognito.

## Description

### Scénario associé

- Fichier de test : [`tests/components/saasAdminRoles.test.ts`](../../tests/components/saasAdminRoles.test.ts)
- Nom / identification : `COMP-SAAS-ROLES-03: révocation affiche le retrait du groupe Cognito`
- Le bouton « Révoquer » demande confirmation pour le compte ciblé. La touche Échap annule sans chargement ni requête. Seule la validation de la seconde demande déclenche le `DELETE /api/admin/admins/:userId`. La page affiche la note de retrait du groupe Cognito.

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
