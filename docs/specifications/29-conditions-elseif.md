---
id: SPEC-29
titre: "Bloc Sinon Si (elseif)"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Bloc Sinon Si (elseif)

## Contexte

Évolution de ArduinoBlock Studio fondée sur le modèle Vue/Pinia.

## Objectifs

Définir le comportement de Bloc Sinon Si (elseif).

## Description

### Comportement

Branche conditionnelle dotée de ses propres instructions et de sa propre comparaison.

### Données et règles métier

Uniquement immédiatement après un Si ; peut être inséré entre un Si et son Sinon ; plusieurs Sinon Si successifs sont interdits.

### Erreurs et cas limites

Les insertions et déplacements invalides sont refusés avant de modifier le programme.

## Contraintes et limites

La simulation est pédagogique ; le navigateur ne compile pas le sketch sur une carte physique.

## Validation

Tester les cas acceptés, refusés, les références de champ et la génération C++ dans tests/unit/conditionalBlocks.test.ts.

## Références

src/stores/workspace.ts · src/services/arduinoCode.ts · src/stores/simulator.ts · src/components/BlockFields.vue
