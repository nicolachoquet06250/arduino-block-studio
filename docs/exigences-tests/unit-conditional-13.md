---
id: "UNIT-CONDITIONAL-13"
titre: "Exigence de test — collects unique declarations recursively and excludes usage or assignment blocks"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Exigence de test — collects unique declarations recursively and excludes usage or assignment blocks

## Contexte

Exigence de non-régression associée au test Vitest « collects unique declarations recursively and excludes usage or assignment blocks ».

## Objectifs

Valider automatiquement : collects unique declarations recursively and excludes usage or assignment blocks.

## Description

### Exigence vérifiable

L'éditeur doit satisfaire « collects unique declarations recursively and excludes usage or assignment blocks ». Cette exigence couvre le modèle conditionnel `if → elseif* → else?` ou la sélection contrôlée de variables/constantes déclarées en mode Utilisation.

### Implémentation du test

- Fichier de test : [`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts)
- Nom / identification : `collects unique declarations recursively and excludes usage or assignment blocks`
- Classification : Vitest / unité
- Préconditions : nouveau store Pinia initialisé pour chaque scénario.
- Résultat attendu : toutes les assertions du scénario passent.

### Traçabilité

Une exigence = un scénario nommé dans `tests/unit/conditionalBlocks.test.ts`.

## Contraintes et limites

Les tests navigateur et la compilation Arduino matérielle restent couverts par des validations distinctes.

## Validation

Exécuter `npm run test:unit`, puis `npm run test:requirements:check`.

## Références

[`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts) · [Index des exigences](README.md)
