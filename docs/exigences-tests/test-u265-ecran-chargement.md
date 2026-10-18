---
id: "TEST-U265"
titre: "Exigence de test — shows a retry action if the application cannot initialize"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — shows a retry action if the application cannot initialize

## Contexte

L'application Vue est servie sur une page HTML contenant un écran de chargement initial.

## Objectifs

En cas d'échec, remplacer l'animation infinie par un message et une action de rechargement.

## Description

### Exigence vérifiable

Le scénario **TEST-U265** doit satisfaire : En cas d'échec, remplacer l'animation infinie par un message et une action de rechargement.

### Implémentation du test

- Fichier de test : [`tests/unit/appLoading.test.ts`](../../tests/unit/appLoading.test.ts)
- Nom / identification : `shows a retry action if the application cannot initialize`
- Classification : unitaires Vitest/jsdom
- Préconditions : chargement initial de la page ou contexte de test isolé
- Résultat attendu : assertions du scénario satisfaites.

## Contraintes et limites

Le progrès est indéterminé : aucun pourcentage de chargement n'est simulé.

## Validation

Exécuter la suite concernée et `npm run test:requirements:check`.

## Références

[Source](../../src/services/appLoading.ts) · [Spécification](../specifications/startup-loading-overlay.md)
