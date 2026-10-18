---
id: "TEST-U266"
titre: "Exigence de test — splash appears before Vue and stays while application resources load"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — splash appears before Vue and stays while application resources load

## Contexte

L'application Vue est servie sur une page HTML contenant un écran de chargement initial.

## Objectifs

Vérifier l'apparition HTML immédiate, le logo, la barre et l'attente du vrai chargement dans Chromium.

## Description

### Exigence vérifiable

Le scénario **TEST-U266** doit satisfaire : Vérifier l'apparition HTML immédiate, le logo, la barre et l'attente du vrai chargement dans Chromium.

### Implémentation du test

- Fichier de test : [`tests/e2e/loading.spec.ts`](../../tests/e2e/loading.spec.ts)
- Nom / identification : `splash appears before Vue and stays while application resources load`
- Classification : E2E Playwright
- Préconditions : chargement initial de la page ou contexte de test isolé
- Résultat attendu : assertions du scénario satisfaites.

## Contraintes et limites

Le progrès est indéterminé : aucun pourcentage de chargement n'est simulé.

## Validation

Exécuter la suite concernée et `npm run test:requirements:check`.

## Références

[Source](../../src/services/appLoading.ts) · [Spécification](../specifications/startup-loading-overlay.md)
