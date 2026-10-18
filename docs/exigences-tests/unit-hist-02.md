---
id: "UNIT-HIST-02"
titre: "Exigence de test — regroupe plusieurs mutations synchrones en une seule étape"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — regroupe plusieurs mutations synchrones en une seule étape

## Contexte

ArduinoBlock Studio conserve l'historique des modifications dans chaque projet en mémoire.

## Objectifs

Vérifier : regroupe plusieurs mutations synchrones en une seule étape.

## Description

### Exigence vérifiable

**UNIT-HIST-02** : regroupe plusieurs mutations synchrones en une seule étape.

### Scénario de test

- Fichier de test : [`tests/unit/history.test.ts`](../../tests/unit/history.test.ts)
- Nom / identification : `regroupe plusieurs mutations synchrones en une seule étape`
- Préconditions : store Pinia et workspace initialisés.
- Résultat attendu : Le comportement est validé conformément à SPEC-57.

## Contraintes et limites

Les modifications de l'historique ne doivent pas affecter les données des autres projets ou les styles du workspace.

## Validation

Exécuter `npm run test:requirements:check` et les suites Vitest.

## Références

[Spécification](../specifications/57-historique-undo-redo.md) · [Test](../../tests/unit/history.test.ts)
