---
id: "TEST-U262"
titre: "Exigence de test — adds no artificial waiting after startup already exceeds 500 ms"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — adds no artificial waiting after startup already exceeds 500 ms

## Contexte

L'application Vue est servie sur une page HTML contenant un écran de chargement initial.

## Objectifs

Aucun allongement artificiel si le démarrage dépasse le seuil de 500 ms.

## Description

### Exigence vérifiable

Le scénario **TEST-U262** doit satisfaire : Aucun allongement artificiel si le démarrage dépasse le seuil de 500 ms.

### Implémentation du test

- Fichier de test : [`tests/unit/appLoading.test.ts`](../../tests/unit/appLoading.test.ts)
- Nom / identification : `adds no artificial waiting after startup already exceeds 500 ms`
- Classification : unitaires Vitest/jsdom
- Préconditions : chargement initial de la page ou contexte de test isolé
- Résultat attendu : assertions du scénario satisfaites.

## Contraintes et limites

Le progrès est indéterminé : aucun pourcentage de chargement n'est simulé.

## Validation

Exécuter la suite concernée et `npm run test:requirements:check`.

## Références

[Source](../../src/services/appLoading.ts) · [Spécification](../specifications/startup-loading-overlay.md)
