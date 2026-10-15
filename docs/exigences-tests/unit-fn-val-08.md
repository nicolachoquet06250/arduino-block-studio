---
id: "UNIT-FN-VAL-08"
titre: "Exigence de test — evaluates nested returned function values and prevents unlimited recursion"
type: specification
statut: implémenté
mise_a_jour: 2026-10-15
---

# Exigence de test — evaluates nested returned function values and prevents unlimited recursion

## Contexte

Vérification de la fonctionnalité SPEC-45 : le bloc Fonction est utilisable comme expression scalaire.

## Objectifs

Valider le scénario : evaluates nested returned function values and prevents unlimited recursion.

## Description

### Exigence vérifiable

Le scénario « evaluates nested returned function values and prevents unlimited recursion » doit réussir et préserver la liaison des fonctions par leur identifiant stable, les arguments et les valeurs retournées.

### Implémentation du test

- Fichier de test : [`tests/unit/functionExpressions.test.ts`](../../tests/unit/functionExpressions.test.ts)
- Nom / identification : `evaluates nested returned function values and prevents unlimited recursion`
- Classification : unit
- Précondition : arbre de fonctions et workspace configurés par le test.
- Résultat attendu : toutes les assertions sont satisfaites.

### Traçabilité

Un seul scénario pour une exigence individuelle. Voir [SPEC-45](../specifications/45-fonctions-en-valeurs.md).

## Contraintes et limites

Tests pédagogiques, sans compilation physique de sketch Arduino.

## Validation

Exécuter `npm run test:unit` et `npm run test:requirements:check`.

## Références

[`tests/unit/functionExpressions.test.ts`](../../tests/unit/functionExpressions.test.ts) · [Index](README.md)
