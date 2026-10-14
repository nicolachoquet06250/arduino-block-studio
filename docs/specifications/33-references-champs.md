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

Un drop de Variable ou Constante sur un champ scalaire admissible crée un badge de référence en mode Utilisation, sans déplacer le bloc d'origine. Le badge contient un `select` permettant de choisir exclusivement une déclaration existante du même type au lieu d'un champ texte libre.

### Données et règles métier

Le mode Utilisation reste verrouillé. Les options de la liste sont les variables ou constantes définies par des blocs du même type en mode Initialisation, y compris dans les blocs imbriqués. Sans déclaration correspondante, le drop est refusé ; si une déclaration est supprimée, la référence conserve le badge mais affiche une sélection vide ou désactivée. Les champs structurels et les grilles de 64 pixels n'acceptent pas de références.

### Erreurs et cas limites

Les insertions et déplacements invalides sont refusés avant de modifier le programme.

## Contraintes et limites

La simulation est pédagogique ; le navigateur ne compile pas le sketch sur une carte physique.

## Validation

Tester les cas acceptés, refusés, les références de champ et la génération C++ dans tests/unit/conditionalBlocks.test.ts.

## Références

src/stores/workspace.ts · src/services/arduinoCode.ts · src/stores/simulator.ts · src/components/BlockFields.vue
