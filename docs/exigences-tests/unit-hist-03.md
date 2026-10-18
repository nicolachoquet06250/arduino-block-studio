---
id: "UNIT-HIST-03"
titre: "Exigence de test — supprime redo après une nouvelle modification"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — supprime redo après une nouvelle modification

## Contexte

ArduinoBlock Studio conserve l'historique des modifications dans chaque projet en mémoire.

## Objectifs

Vérifier : supprime redo après une nouvelle modification.

## Description

### Exigence vérifiable

**UNIT-HIST-03** : supprime redo après une nouvelle modification.

### Scénario de test

- Fichier de test : [`tests/unit/history.test.ts`](../../tests/unit/history.test.ts)
- Nom / identification : `supprime redo après une nouvelle modification`
- Préconditions : store Pinia et workspace initialisés.
- Résultat attendu : Le comportement est validé conformément à SPEC-57.

## Contraintes et limites

Les modifications de l'historique ne doivent pas affecter les données des autres projets ou les styles du workspace.

## Validation

Exécuter `npm run test:requirements:check` et les suites Vitest.

## Références

[Spécification](../specifications/57-historique-undo-redo.md) · [Test](../../tests/unit/history.test.ts)
