---
id: "COMP-HIST-01"
titre: "Exigence de test — expose les boutons et le panneau dans les onglets existants"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — expose les boutons et le panneau dans les onglets existants

## Contexte

ArduinoBlock Studio conserve l'historique des modifications dans chaque projet en mémoire.

## Objectifs

Vérifier : expose les boutons et le panneau dans les onglets existants.

## Description

### Exigence vérifiable

**COMP-HIST-01** : expose les boutons et le panneau dans les onglets existants.

### Scénario de test

- Fichier de test : [`tests/components/history.test.ts`](../../tests/components/history.test.ts)
- Nom / identification : `expose les boutons et le panneau dans les onglets existants`
- Préconditions : store Pinia et workspace initialisés.
- Résultat attendu : Le comportement est validé conformément à SPEC-57.

## Contraintes et limites

Les modifications de l'historique ne doivent pas affecter les données des autres projets ou les styles du workspace.

## Validation

Exécuter `npm run test:requirements:check` et les suites Vitest.

## Références

[Spécification](../specifications/57-historique-undo-redo.md) · [Test](../../tests/components/history.test.ts)
