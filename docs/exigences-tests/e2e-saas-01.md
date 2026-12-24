---
id: "E2E-SAAS-01"
titre: "Exigence de test — la home Nuxt rend la landing réelle"
type: specification
statut: implémenté
mise_a_jour: 2026-12-16
---

# Exigence de test — la home Nuxt rend la landing réelle

## Contexte

Lot 1 SaaS (branche feat/saas-nuxt4) : squelette Nuxt 4 servant la home réelle, l'éditeur existant et le serveur Nitro.

## Objectifs

Valider automatiquement : la home Nuxt rend la landing réelle.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-01: la home Nuxt rend la landing réelle`
- Résultat attendu : le titre réel « Vos idées prennent vie sur Arduino. » et le CTA « Essayer gratuitement » sont visibles sur /.

## Contraintes et limites

Smoke test du squelette uniquement : aucun compte, paiement ou donnée réelle. Le preview testé est le build `.output`.

## Validation

Exécuter `npm run build` puis `npx playwright test tests/e2e/saasSmoke.spec.ts`.

## Références

[`SPEC-73`](../specifications/73-saas-vue-ensemble-plans.md) · [Index des exigences](README.md)
