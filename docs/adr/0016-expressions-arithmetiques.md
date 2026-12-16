---
id: ADR-0016
titre: "ADR-0016 — Expressions arithmétiques composables"
type: adr
statut: adopté
mise_a_jour: 2026-10-14
---

# ADR-0016 — Expressions arithmétiques composables

## Contexte

Des opérateurs +, −, ×, ÷ et % doivent être utilisables à l'intérieur des champs existants, y compris avec les références Variable/Constante.

## Objectifs

Offrir des expressions imbriquées, du C++ déterministe et une simulation cohérente sans déplacer les blocs utilisés comme expressions.

## Description

### Décision constatée

Les cinq blocs `op_add`, `op_subtract`, `op_multiply`, `op_divide` et `op_modulo` sont enregistrés dans une catégorie de la palette. Le modèle typé `FieldOperation` se compose de deux valeurs `FieldValue` ; `FieldValue` est récursif. Le drop copie l’expression du bloc source vers le champ cible. `ExpressionValue.vue` permet de modifier chaque branche et de déposer d'autres expressions ou des références verrouillées. Le store Pinia valide le chemin d'expression et les noms déclarés.

### Conséquences

Le code Arduino parenthèse systématiquement les opérations ; la division utilise un quotient flottant, le modulo des entiers. Pour `/` et `%`, une valeur de diviseur nulle retourne zéro dans le simulateur et dans le C++ généré. L’expression autonome peut servir de source de drag-and-drop mais ne produit pas de statement isolé.

### Autres options

Le code C++ libre en texte et les sous-blocs de type instruction comme opérandes ont été écartés afin d’empêcher la génération non contrôlée.

## Contraintes et limites

La profondeur est bornée à huit opérations imbriquées. La protection contre zéro n’est pas une analyse d'intervalle complète. La simulation reste pédagogique.

## Validation

Exécuter les tests unitaires, composants, Playwright E2E, le typecheck, la couverture V8 et le build. Voir `docs/exigences-tests/` pour la traçabilité.

## Références

[Types](../../shared/types/blocks.ts) · [Opérations](../../app/services/operations.ts) · [Store](../../app/stores/workspace.ts) · [Code C++](../../app/services/arduinoCode.ts) · [UI](../../app/components/ExpressionValue.vue)
