---
id: "UNIT-HIST-05"
titre: "Exigence de test — ne crée pas une étape pour la simple sélection d’un onglet"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — ne crée pas une étape pour la simple sélection d’un onglet

## Contexte

ArduinoBlock Studio conserve l'historique des modifications dans chaque projet en mémoire.

## Objectifs

Vérifier : ne crée pas une étape pour la simple sélection d’un onglet.

## Description

### Exigence vérifiable

**UNIT-HIST-05** : ne crée pas une étape pour la simple sélection d’un onglet.

### Scénario de test

- Fichier de test : [`tests/unit/history.test.ts`](../../tests/unit/history.test.ts)
- Nom / identification : `ne crée pas une étape pour la simple sélection d’un onglet`
- Préconditions : store Pinia et workspace initialisés.
- Résultat attendu : Le comportement est validé conformément à SPEC-57.

## Contraintes et limites

Les modifications de l'historique ne doivent pas affecter les données des autres projets ou les styles du workspace.

## Validation

Exécuter `npm run test:requirements:check` et les suites Vitest.

## Références

[Spécification](../specifications/57-historique-undo-redo.md) · [Test](../../tests/unit/history.test.ts)
