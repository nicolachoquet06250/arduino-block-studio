---
id: "TEST-U261"
titre: "Exigence de test — calculates the minimum loading delay without showing fake progress"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — calculates the minimum loading delay without showing fake progress

## Contexte

L'application Vue est servie sur une page HTML contenant un écran de chargement initial.

## Objectifs

Calcul du temps restant, de 0 à 1 000 ms, pour garder un loader honnête.

## Description

### Exigence vérifiable

Le scénario **TEST-U261** doit satisfaire : Calcul du temps restant, de 0 à 1 000 ms, pour garder un loader honnête.

### Implémentation du test

- Fichier de test : [`tests/unit/appLoading.test.ts`](../../tests/unit/appLoading.test.ts)
- Nom / identification : `calculates the minimum loading delay without showing fake progress`
- Classification : unitaires Vitest/jsdom
- Préconditions : chargement initial de la page ou contexte de test isolé
- Résultat attendu : assertions du scénario satisfaites.

## Contraintes et limites

Le progrès est indéterminé : aucun pourcentage de chargement n'est simulé.

## Validation

Exécuter la suite concernée et `npm run test:requirements:check`.

## Références

[Source](../../src/services/appLoading.ts) · [Spécification](../specifications/startup-loading-overlay.md)
