---
id: "UNIT-SAAS-03"
titre: "Exigence de test — inscription, confirmation email et connexion"
type: specification
statut: implémenté
mise_a_jour: 2026-12-16
---

# Exigence de test — inscription, confirmation email et connexion

## Contexte

Lot 2 SaaS : comptes, dashboard client et super admin en mode développement documenté (NUXT_AUTH_DEV_MODE=true).

## Objectifs

Valider automatiquement : inscription, confirmation email et connexion.

## Description

### Scénario associé

- Fichier de test : [`tests/unit/saasPermissions.test.ts`](../../tests/unit/saasPermissions.test.ts)
- Nom / identification : `finance : abonnements, prix, promo, audit, pas la modération`
- Résultat attendu : inscription, confirmation email et connexion : parcours vérifié de bout en bout dans le navigateur.

## Contraintes et limites

Mode dev uniquement : comptes de démonstration et base mémoire, aucun identifiant Cognito/MySQL réel. Le preview testé est le build `.output`.

## Validation

Exécuter `npm run build` puis `npx playwright test tests/unit/saasPermissions.test.ts`.

## Références

[`SPEC-73`](../specifications/73-saas-vue-ensemble-plans.md) · [Index des exigences](README.md)
