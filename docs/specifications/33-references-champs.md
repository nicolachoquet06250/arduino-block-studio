---
id: SPEC-33
titre: "Références typées dans les champs"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Références typées dans les champs

## Contexte

Évolution de ArduinoBlock Studio fondée sur le modèle Vue/Pinia.

## Objectifs

Définir le comportement de Références typées dans les champs.

## Description

### Comportement

Un drop de Variable ou Constante sur un champ scalaire admissible crée un badge de référence, sans déplacer le bloc d’origine.

### Données et règles métier

Le mode Utilisation est verrouillé ; les champs structurels et les grilles de 64 pixels n’acceptent pas de références.

### Erreurs et cas limites

Les insertions et déplacements invalides sont refusés avant de modifier le programme.

## Contraintes et limites

La simulation est pédagogique ; le navigateur ne compile pas le sketch sur une carte physique.

## Validation

Tester les cas acceptés, refusés, les références de champ et la génération C++ dans tests/unit/conditionalBlocks.test.ts.

## Références

src/stores/workspace.ts · src/services/arduinoCode.ts · src/stores/simulator.ts · src/components/BlockFields.vue
