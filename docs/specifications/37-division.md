---
id: "SPEC-37"
titre: "SPEC-37 — Division (/)"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-37 — Division (/)

## Contexte

Le catalogue ArduinoBlock Studio fournit des expressions arithmétiques destinées aux champs scalaires des blocs.

## Objectifs

Permettre l’opération `a / b` en conservant les données structurées, la génération C++ et la simulation pédagogique.

## Description

### Comportement

Le bloc `op_divide`, dans la catégorie **Opérations**, présente les opérandes `left` et `right`. Divise l’opérande gauche par l’opérande droit, avec conversion flottante en C++. On peut le glisser depuis la palette ou copier un bloc existant dans une case de valeur, de clé ou d'index compatible, sans déplacer le bloc d’origine.

### Données et règles métier

Un dépôt crée `FieldOperation {kind:'operation',operator:'/',left,right}`. Chaque opérande accepte un nombre, une variable ou constante déjà déclarée (verrouillée en mode Utilisation), ou une autre opération. On peut modifier les opérandes depuis le composant `ExpressionValue.vue` ; le modèle est copié plutôt que partagé. La profondeur autorisée est limitée pour préserver la stabilité. La génération C++ applique explicitement les parenthèses et le simulateur calcule récursivement.

### Erreurs et cas limites

Quand le diviseur est zéro, le résultat est défini à 0 par le générateur C++ et le simulateur pour éviter une division invalide. Les drops sur un nom de déclaration, sur le mode, l'opérateur d'un `if` ou une grille matricielle sont refusés. Une expression n’émet pas d’instruction isolée dans le sketch : elle doit être utilisée dans un champ.

## Contraintes et limites

Il s’agit d’expressions arithmétiques scalaires, pas de calculs sur tableaux ; les références à des symboles non déclarés sont refusées. La simulation ne compile pas de sketch sur du matériel réel.

## Validation

Tests de modèle, de copie, de composition et de calcul dans `tests/unit/operations.test.ts`, de rendu dans `tests/components/interactions.test.ts`, et de drag-and-drop dans `tests/e2e/desktop.spec.ts`.

## Références

[Types](../../shared/types/blocks.ts) · [Opérations](../../app/services/operations.ts) · [Générateur](../../app/services/arduinoCode.ts) · [Simulateur](../../app/stores/simulator.ts) · [Rendu](../../app/components/ExpressionValue.vue)
