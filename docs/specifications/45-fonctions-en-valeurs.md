---
id: SPEC-45
titre: "SPEC-45 — Appel de fonction en valeur"
type: specification
statut: implémenté
mise_a_jour: 2026-10-15
---

# SPEC-45 — Appel de fonction en valeur

## Contexte

Un bloc Fonction doit pouvoir être déposé dans les champs de valeur existants au même titre qu'une variable ou une opération.

## Objectifs

Permettre de composer des appels de fonctions avec des arguments et d'utiliser le résultat retourné dans un autre bloc, sans déplacer ou exécuter indépendamment le bloc source.

## Description

### Comportement

Un drag-and-drop du bloc Fonction depuis la palette ou l'algorithme vers un champ scalaire compatible crée une expression affichant un sélecteur de fonction et ses arguments. Les arguments acceptent eux-mêmes des nombres, variables, constantes, paramètres locaux, opérations et appels de fonctions, de manière récursive et avec une profondeur bornée.

### Données et règles métier

La référence en valeur utilise `FieldFunctionCall { kind: 'function', functionId, args }` et ses arguments sont indexés par `arg_<parameterId>`. Les changements de nom de fonction et de paramètres ne brisent pas les références, qui sont conservées par ID. Un changement de fonction dans le sélecteur actualise les arguments ; un ajout ou retrait de paramètres dans le blueprint synchronise les appels en valeur. La suppression d'une fonction invalide remet sa référence à `0`.

Le générateur C++ produit `ab_fn_nom(arg1, ...)` comme expression en émettant les prototypes avant les utilisations dans les initialisations globales. Le simulateur évalue les arguments avant l'appel, utilise une portée de paramètres et retourne le résultat du premier Return atteint. Le niveau de récursion est limité.

### Erreurs et cas limites

Les champs structuraux (nom, type, mode, opérateur, fonction sélectionnée) et grilles matricielles ne sont pas des valeurs scalaires et refusent le drop. Un bloc source déplacé hors d'une zone valide reste à sa position initiale. Une fonction inexistante ou un appel récursif excessif ne provoque pas de boucle infinie dans la simulation.

### Validation stricte des types (SPEC-46)

Les appels utilisés comme valeur sont filtrés selon le type exact `returnType` de leur fonction et le type attendu par la destination. Un drop d'appel source incompatible est refusé sans substitution. Chaque argument d'appel imbriqué est validé selon le type de sa propre déclaration.

## Contraintes et limites

Le langage reste un sous-ensemble pédagogique du C++ Arduino et ne compile pas sur une carte physique. La profondeur des expressions est limitée à huit niveaux et la récursion simulée à seize appels.

## Validation

Tests unitaires dans `tests/unit/functionExpressions.test.ts`, tests Vue dans `tests/components/interactions.test.ts`, Playwright dans `tests/e2e/desktop.spec.ts` et validation CI avec couverture V8, build et publication.

## Références

[Types](../../shared/types/blocks.ts) · [Store](../../app/stores/workspace.ts) · [ExpressionValue](../../app/components/ExpressionValue.vue) · [Arduino C++](../../app/services/arduinoCode.ts) · [Simulateur](../../app/stores/simulator.ts)
