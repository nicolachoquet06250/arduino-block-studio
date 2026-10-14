---
id: SPEC-31
titre: "Bloc Variable à trois modes"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Bloc Variable à trois modes

## Contexte

Évolution de ArduinoBlock Studio fondée sur le modèle Vue/Pinia.

## Objectifs

Définir le comportement de Bloc Variable à trois modes.

## Description

### Comportement

Modes Initialisation, Utilisation et Assignation, avec nom et valeur paramétrables.

### Données et règles métier

Les références déposées dans les champs sont toujours des utilisations verrouillées.

### Erreurs et cas limites

Les insertions et déplacements invalides sont refusés avant de modifier le programme.

## Contraintes et limites

La simulation est pédagogique ; le navigateur ne compile pas le sketch sur une carte physique.

## Validation

Tester les cas acceptés, refusés, les références de champ et la génération C++ dans tests/unit/conditionalBlocks.test.ts.

## Références

src/stores/workspace.ts · src/services/arduinoCode.ts · src/stores/simulator.ts · src/components/BlockFields.vue
