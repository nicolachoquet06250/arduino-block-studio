---
id: "TEST-PALETTE-01"
titre: "Exigence de test — assigns each of the 75 block definitions to exactly one of 20 categories in five families"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-17"
---

# Exigence de test — assigns each of the 75 block definitions to exactly one of 20 categories in five families

## Contexte

Nouvelle navigation hiérarchique de la palette d'ArduinoBlock Studio.

## Objectifs

Vérifier 75 définitions, 20 catégories uniques et 5 familles reconnues.

## Description

### Exigence vérifiable

Le cas `assigns each of the 75 block definitions to exactly one of 20 categories in five families` du test de composants doit réussir dans l'environnement Vitest avec jsdom.

### Implémentation du test

- Fichier de test : [`tests/components/components.test.ts`](../../tests/components/components.test.ts)
- Nom / identification : `assigns each of the 75 block definitions to exactly one of 20 categories in five families`
- Classification : Test de composants Vue
- Préconditions : store Pinia initialisé avec une application montée si nécessaire
- Résultat attendu : toutes les assertions du test associé sont vérifiées.

### Traçabilité

Une exigence, un test, un fichier de traçabilité.

## Contraintes et limites

La validation visuelle multi-navigateurs et les interactions tactiles réelles ne sont pas couvertes par ce test de composant.

## Validation

Exécuter `npm run test:components`.

## Références

[`tests/components/components.test.ts`](../../tests/components/components.test.ts) · [SPEC-02](../specifications/02-palette-categories.md)
