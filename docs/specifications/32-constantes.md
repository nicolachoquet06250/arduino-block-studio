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

Modes Initialisation et Utilisation, nom, type et valeur initiale. En **Utilisation**, le nom est un `select` proposant exclusivement les noms de constantes déclarées avec le mode Initialisation.

### Données et règles métier

Pas de mode assignation ; la déclaration générée est constante en Arduino C++. La liste de noms est unique, récursive et propre aux constantes ; elle ne contient pas les variables. Un nom absent n'est jamais accepté. Sans déclaration, le sélecteur affiche « Aucune déclaration » et est désactivé.

### Erreurs et cas limites

Les insertions et déplacements invalides sont refusés avant de modifier le programme.

### Validation stricte des types (SPEC-46)

Les onze types Arduino sont disponibles. La valeur d'une constante de type `T` accepte les seules références de type exactement `T`. Les retours de fonction et paramètres locaux sont contrôlés de la même manière. Une connexion incompatible est refusée avant modification de la valeur.

## Contraintes et limites

La simulation est pédagogique ; le navigateur ne compile pas le sketch sur une carte physique.

## Validation

Tester les cas acceptés, refusés, les références de champ et la génération C++ dans tests/unit/conditionalBlocks.test.ts.

## Références

src/stores/workspace.ts · src/services/arduinoCode.ts · src/stores/simulator.ts · src/components/BlockFields.vue
