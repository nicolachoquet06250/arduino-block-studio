---
id: SPEC-30
titre: "Bloc Sinon (else)"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Bloc Sinon (else)

## Contexte

Évolution de ArduinoBlock Studio fondée sur le modèle Vue/Pinia.

## Objectifs

Définir le comportement de Bloc Sinon (else).

## Description

### Comportement

Branche conditionnelle exécutée quand les précédentes échouent.

### Données et règles métier

Un `else` peut suivre directement le `if` ou le dernier d'une suite de plusieurs `elseif` consécutifs. Il clôt la chaîne : aucune instruction, variable, déclaration ou nouveau `if` ne peut être intercalé entre les branches.

### Erreurs et cas limites

Les insertions et déplacements invalides sont refusés avant de modifier le programme.

## Contraintes et limites

La simulation est pédagogique ; le navigateur ne compile pas le sketch sur une carte physique.

## Validation

Tester les cas acceptés, refusés, les références de champ et la génération C++ dans tests/unit/conditionalBlocks.test.ts.

## Références

src/stores/workspace.ts · src/services/arduinoCode.ts · src/stores/simulator.ts · src/components/BlockFields.vue
