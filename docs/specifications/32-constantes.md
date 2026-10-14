---
id: SPEC-32
titre: "Bloc Constante à deux modes"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Bloc Constante à deux modes

## Contexte

Évolution de ArduinoBlock Studio fondée sur le modèle Vue/Pinia.

## Objectifs

Définir le comportement de Bloc Constante à deux modes.

## Description

### Comportement

Modes Initialisation et Utilisation, nom, type et valeur initiale.

### Données et règles métier

Pas de mode assignation ; la déclaration générée est constante en Arduino C++.

### Erreurs et cas limites

Les insertions et déplacements invalides sont refusés avant de modifier le programme.

## Contraintes et limites

La simulation est pédagogique ; le navigateur ne compile pas le sketch sur une carte physique.

## Validation

Tester les cas acceptés, refusés, les références de champ et la génération C++ dans tests/unit/conditionalBlocks.test.ts.

## Références

src/stores/workspace.ts · src/services/arduinoCode.ts · src/stores/simulator.ts · src/components/BlockFields.vue
