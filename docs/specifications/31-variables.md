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

Modes Initialisation, Utilisation et Assignation. En **Utilisation**, le nom n'est plus un champ texte : il devient une liste déroulante des noms de variables **déclarées par des blocs Variable en mode Initialisation**, y compris dans les conteneurs.

### Données et règles métier

Les références déposées dans les champs restent des utilisations verrouillées. Le `select` du bloc Variable en mode Utilisation est alimenté par les déclarations de variable de tout l'arbre (noms uniques, dans l'ordre). Les variables seulement utilisées ou assignées ne sont pas proposées. Lors du passage au mode Utilisation, la première déclaration disponible est sélectionnée si l'ancien nom n'existe pas ; sinon la sélection est vide et la liste désactivée. Les noms arbitraires sont refusés par Pinia.

### Erreurs et cas limites

Les insertions et déplacements invalides sont refusés avant de modifier le programme.

## Contraintes et limites

La simulation est pédagogique ; le navigateur ne compile pas le sketch sur une carte physique.

## Validation

Tester les cas acceptés, refusés, les références de champ et la génération C++ dans tests/unit/conditionalBlocks.test.ts.

## Références

src/stores/workspace.ts · src/services/arduinoCode.ts · src/stores/simulator.ts · src/components/BlockFields.vue
