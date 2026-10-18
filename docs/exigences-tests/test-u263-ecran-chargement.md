---
id: "TEST-U263"
titre: "Exigence de test — keeps the overlay visible for one second even when the app boots immediately"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — keeps the overlay visible for one second even when the app boots immediately

## Contexte

L'application Vue est servie sur une page HTML contenant un écran de chargement initial.

## Objectifs

L'overlay ne se masque pas avant 1 000 ms lorsque l'interface est déjà prête.

## Description

### Exigence vérifiable

Le scénario **TEST-U263** doit satisfaire : L'overlay ne se masque pas avant 1 000 ms lorsque l'interface est déjà prête.

### Implémentation du test

- Fichier de test : [`tests/unit/appLoading.test.ts`](../../tests/unit/appLoading.test.ts)
- Nom / identification : `keeps the overlay visible for one second even when the app boots immediately`
- Classification : unitaires Vitest/jsdom
- Préconditions : chargement initial de la page ou contexte de test isolé
- Résultat attendu : assertions du scénario satisfaites.

## Contraintes et limites

Le progrès est indéterminé : aucun pourcentage de chargement n'est simulé.

## Validation

Exécuter la suite concernée et `npm run test:requirements:check`.

## Références

[Source](../../src/services/appLoading.ts) · [Spécification](../specifications/startup-loading-overlay.md)
