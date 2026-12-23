---
id: "E2E-SAAS-03"
titre: "Exigence de test — la route éditeur charge l’éditeur existant"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — la route éditeur charge l’éditeur existant

## Contexte

Lot 1 SaaS (branche feat/saas-nuxt4) : squelette Nuxt 4 servant la home réelle, l'éditeur existant et le serveur Nitro.

## Objectifs

Vérifier le chargement de l’éditeur, l’absence du badge de version et le retour à l’accueil par le titre.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/saasSmoke.spec.ts`](../../tests/e2e/saasSmoke.spec.ts)
- Nom / identification : `E2E-SAAS-03: la route éditeur charge l’éditeur existant`
- Résultat attendu : /editor/ charge l'éditeur existant en client-only, écran de chargement masqué et marque Arduino Block Studio visible (sans suffixe déconnecté, SPEC-91).

## Contraintes et limites

Smoke test du squelette uniquement : aucun compte, paiement ou donnée réelle. Le preview testé est le build `.output`.

## Validation

Exécuter `npm run build` puis `npx playwright test tests/e2e/saasSmoke.spec.ts`.

## Références

[`SPEC-73`](../specifications/73-saas-vue-ensemble-plans.md) · [Index des exigences](README.md)
