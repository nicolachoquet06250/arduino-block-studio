---
id: "TEST-U264"
titre: "Exigence de test — attente du chargement réel"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — attente du chargement réel

## Contexte

Les ressources peuvent nécessiter plus de 1 000 ms.

## Objectifs

Conserver le loader au-delà du seuil si la page n'est pas chargée.

## Description

- Fichier de test : [`tests/unit/appLoading.test.ts`](../../tests/unit/appLoading.test.ts)
- Nom / identification : `waits for the real window load event if resources exceed the minimum time`
- Résultat attendu : le loader reste visible avant `window.load` même après 1 000 ms.

## Contraintes et limites

Les ressources initiales sont celles prises en compte par le navigateur pour `window.load`.

## Validation

Exécuter `npm run test:unit` et `npm run test:requirements:check`.

## Références

[Implémentation](../../src/services/appLoading.ts) · [Spécification](../specifications/startup-loading-overlay.md)
