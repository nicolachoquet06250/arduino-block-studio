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

Modes Initialisation, Utilisation et Assignation. En **Utilisation et Assignation**, le nom n'est plus un champ texte : il devient une liste déroulante des noms de variables **déclarées par des blocs Variable en mode Initialisation**, y compris dans les conteneurs. Seul le mode Initialisation conserve la saisie libre du nom.

### Données et règles métier

Les références déposées dans les champs restent des utilisations verrouillées. Les `select` du bloc Variable en modes Utilisation **et Assignation** sont alimentés par les déclarations de variable de tout l'arbre (noms uniques, dans l'ordre). Les variables seulement utilisées ou assignées, ainsi que les constantes, ne sont pas proposées. Lors du passage à l'un de ces modes, la première déclaration disponible est sélectionnée si l'ancien nom n'existe pas ; sinon la sélection est vide et la liste désactivée. Pinia refuse les noms non déclarés dans les deux modes. Le retour au mode Initialisation rétablit la saisie libre.

### Erreurs et cas limites

Les insertions et déplacements invalides sont refusés avant de modifier le programme.

### Validation stricte des types (SPEC-46)

Les onze types Arduino sont proposés à l'initialisation. La valeur d'une variable `T` (ou son assignation) ne peut référencer qu'une déclaration de variable, de constante, un paramètre local ou un retour de fonction exactement de type `T`. Le contrôle est appliqué par Pinia, y compris aux drops, et une modification de type qui invaliderait des références existantes est refusée.

## Contraintes et limites

La simulation est pédagogique ; le navigateur ne compile pas le sketch sur une carte physique.

## Validation

Tester les cas acceptés, refusés, les références de champ et la génération C++ dans tests/unit/conditionalBlocks.test.ts.

## Références

src/stores/workspace.ts · src/services/arduinoCode.ts · src/stores/simulator.ts · src/components/BlockFields.vue
