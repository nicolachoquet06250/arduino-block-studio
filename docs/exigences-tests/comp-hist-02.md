---
id: "COMP-HIST-02"
titre: "Exigence de test — intercepte Ctrl+Z et Ctrl+Y hors des entrées de texte"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — intercepte Ctrl+Z et Ctrl+Y hors des entrées de texte

## Contexte

ArduinoBlock Studio conserve l'historique des modifications dans chaque projet en mémoire.

## Objectifs

Vérifier : intercepte Ctrl+Z et Ctrl+Y hors des entrées de texte.

## Description

### Exigence vérifiable

**COMP-HIST-02** : intercepte Ctrl+Z et Ctrl+Y hors des entrées de texte.

### Scénario de test

- Fichier de test : [`tests/components/history.test.ts`](../../tests/components/history.test.ts)
- Nom / identification : `intercepte Ctrl+Z et Ctrl+Y hors des entrées de texte`
- Préconditions : store Pinia et workspace initialisés.
- Résultat attendu : Le comportement est validé conformément à SPEC-57.

## Contraintes et limites

Les modifications de l'historique ne doivent pas affecter les données des autres projets ou les styles du workspace.

## Validation

Exécuter `npm run test:requirements:check` et les suites Vitest.

## Références

[Spécification](../specifications/57-historique-undo-redo.md) · [Test](../../tests/components/history.test.ts)
