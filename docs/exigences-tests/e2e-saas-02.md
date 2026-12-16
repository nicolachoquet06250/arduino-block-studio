---
id: "E2E-SAAS-02"
titre: "Exigence de test — /api/health répond ok"
type: specification
statut: implémenté
mise_a_jour: 2026-12-16
---

# Exigence de test — /api/health répond ok

## Contexte

Lot 1 SaaS (branche feat/saas-nuxt4) : squelette Nuxt 4 servant la home réelle, l'éditeur existant et le serveur Nitro.

## Objectifs

Valider automatiquement : /api/health répond ok.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-02: /api/health répond ok`
- Résultat attendu : GET /api/health renvoie 200 avec status ok, service arduino-block-studio et un timestamp.

## Contraintes et limites

Smoke test du squelette uniquement : aucun compte, paiement ou donnée réelle. Le preview testé est le build `.output`.

## Validation

Exécuter `npm run build` puis `npx playwright test tests/e2e/saasSmoke.spec.ts`.

## Références

[`SPEC-73`](../specifications/73-saas-vue-ensemble-plans.md) · [Index des exigences](README.md)
