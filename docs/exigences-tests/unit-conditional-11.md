---
id: "UNIT-CONDITIONAL-11"
titre: "Exigence de test — reorders consecutive else-if branches without splitting their chain"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Exigence de test — reorders consecutive else-if branches without splitting their chain

## Contexte

Exigence de non-régression associée au test Vitest « reorders consecutive else-if branches without splitting their chain ».

## Objectifs

Valider automatiquement : reorders consecutive else-if branches without splitting their chain.

## Description

### Exigence vérifiable

L'éditeur doit satisfaire « reorders consecutive else-if branches without splitting their chain ». Cette exigence couvre le modèle conditionnel `if → elseif* → else?` ou la sélection contrôlée de variables/constantes déclarées en mode Utilisation.

### Implémentation du test

- Fichier de test : [`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts)
- Nom / identification : `reorders consecutive else-if branches without splitting their chain`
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
