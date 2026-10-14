---
id: "UNIT-CONDITIONAL-15"
titre: "Exigence de test — rejects undeclared expression drops and prevents free reference edits"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Exigence de test — rejects undeclared expression drops and prevents free reference edits

## Contexte

Exigence de non-régression associée au test Vitest « rejects undeclared expression drops and prevents free reference edits ».

## Objectifs

Valider automatiquement : rejects undeclared expression drops and prevents free reference edits.

## Description

### Exigence vérifiable

L'éditeur doit satisfaire « rejects undeclared expression drops and prevents free reference edits ». Cette exigence couvre le modèle conditionnel `if → elseif* → else?` ou la sélection contrôlée de variables/constantes déclarées en mode Utilisation.

### Implémentation du test

- Fichier de test : [`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts)
- Nom / identification : `rejects undeclared expression drops and prevents free reference edits`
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
