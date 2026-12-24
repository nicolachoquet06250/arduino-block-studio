---
id: "E2E-SAAS-06"
titre: "Exigence de test — refus administration pour un client"
type: specification
statut: implémenté
mise_a_jour: 2026-12-16
---

# Exigence de test — refus administration pour un client

## Contexte

Lot 2 SaaS : comptes, dashboard client et super admin en mode développement documenté (NUXT_AUTH_DEV_MODE=true).

## Objectifs

Valider automatiquement : refus administration pour un client.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-06: un client ne peut pas accéder à l’administration`
- Résultat attendu : refus administration pour un client : parcours vérifié de bout en bout dans le navigateur.

## Contraintes et limites

Mode dev uniquement : comptes de démonstration et base mémoire, aucun identifiant Cognito/MySQL réel. Le preview testé est le build `.output`.

## Validation

Exécuter `npm run build` puis `npx playwright test tests/e2e/saasSmoke.spec.ts`.

## Références

[`SPEC-73`](../specifications/73-saas-vue-ensemble-plans.md) · [Index des exigences](README.md)
