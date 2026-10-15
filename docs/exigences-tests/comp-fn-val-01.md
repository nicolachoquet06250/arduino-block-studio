---
id: "COMP-FN-VAL-01"
titre: "Exigence de test — component: function value drop renders a function selector with editable arguments"
type: specification
statut: implémenté
mise_a_jour: 2026-10-15
---

# Exigence de test — component: function value drop renders a function selector with editable arguments

## Contexte

Vérification de la fonctionnalité SPEC-45 : le bloc Fonction est utilisable comme expression scalaire.

## Objectifs

Valider le scénario : component: function value drop renders a function selector with editable arguments.

## Description

### Exigence vérifiable

Le scénario « component: function value drop renders a function selector with editable arguments » doit réussir et préserver la liaison des fonctions par leur identifiant stable, les arguments et les valeurs retournées.

### Implémentation du test

- Fichier de test : [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- Nom / identification : `component: function value drop renders a function selector with editable arguments`
- Classification : components
- Précondition : arbre de fonctions et workspace configurés par le test.
- Résultat attendu : toutes les assertions sont satisfaites.

### Traçabilité

Un seul scénario pour une exigence individuelle. Voir [SPEC-45](../specifications/45-fonctions-en-valeurs.md).

## Contraintes et limites

Tests pédagogiques, sans compilation physique de sketch Arduino.

## Validation

Exécuter `npm run test:components` et `npm run test:requirements:check`.

## Références

[`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts) · [Index](README.md)
