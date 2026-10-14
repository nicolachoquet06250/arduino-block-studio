---
id: SPEC-28
titre: "Bloc Si (if)"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Bloc Si (if)

## Contexte

Évolution de ArduinoBlock Studio fondée sur le modèle Vue/Pinia.

## Objectifs

Définir le comportement de Bloc Si (if).

## Description

### Comportement

Conteneur de conditions combinant une valeur de gauche, un opérateur de comparaison et une valeur de droite.

### Données et règles métier

Peut être inséré partout sauf au milieu d’une chaîne Si/Sinon Si/Sinon déjà formée.

### Erreurs et cas limites

Les insertions et déplacements invalides sont refusés avant de modifier le programme.

## Contraintes et limites

La simulation est pédagogique ; le navigateur ne compile pas le sketch sur une carte physique.

## Validation

Tester les cas acceptés, refusés, les références de champ et la génération C++ dans tests/unit/conditionalBlocks.test.ts.

## Références

src/stores/workspace.ts · src/services/arduinoCode.ts · src/stores/simulator.ts · src/components/BlockFields.vue
