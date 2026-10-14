---
id: "UNIT-CONDITIONAL-16"
titre: "Exigence de test — selects only initialized variable names when switching to assignment"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Exigence de test — selects only initialized variable names when switching to assignment

## Contexte

Scénario de non-régression de la liste déroulante en mode Assignation du bloc Variable.

## Objectifs

Vérifier : selects only initialized variable names when switching to assignment.

## Description

### Exigence vérifiable

Le bloc Variable en mode Assignation sélectionne une variable déclarée en mode Initialisation ; les constantes et les noms libres sont exclus, sans changer la saisie libre du mode Initialisation.

### Implémentation du test

- Fichier de test : [`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts)
- Nom / identification : `selects only initialized variable names when switching to assignment`
- Classification : Vitest / unité
- Préconditions : application ou store initialisé avec les déclarations nécessaires.
- Résultat attendu : les assertions du scénario sont satisfaites.

### Traçabilité

Une exigence par scénario de test, reliée au fichier source et à [SPEC-31](../specifications/31-variables.md).

## Contraintes et limites

Ces scénarios ne compilent pas de sketch sur une carte Arduino réelle.

## Validation

Exécuter `npm run test:unit` et `npm run test:requirements:check`.

## Références

[`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts) · [Index des exigences](README.md)
