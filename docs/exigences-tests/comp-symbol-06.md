---
id: "COMP-SYMBOL-06"
titre: "Exigence de test — component: assignment select is disabled when no other variable is declared"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Exigence de test — component: assignment select is disabled when no other variable is declared

## Contexte

Scénario de non-régression de la liste déroulante en mode Assignation du bloc Variable.

## Objectifs

Vérifier : component: assignment select is disabled when no other variable is declared.

## Description

### Exigence vérifiable

Le bloc Variable en mode Assignation sélectionne une variable déclarée en mode Initialisation ; les constantes et les noms libres sont exclus, sans changer la saisie libre du mode Initialisation.

### Implémentation du test

- Fichier de test : [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- Nom / identification : `component: assignment select is disabled when no other variable is declared`
- Classification : Vitest / composant
- Préconditions : application ou store initialisé avec les déclarations nécessaires.
- Résultat attendu : les assertions du scénario sont satisfaites.

### Traçabilité

Une exigence par scénario de test, reliée au fichier source et à [SPEC-31](../specifications/31-variables.md).

## Contraintes et limites

Ces scénarios ne compilent pas de sketch sur une carte Arduino réelle.

## Validation

Exécuter `npm run test:components` et `npm run test:requirements:check`.

## Références

[`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts) · [Index des exigences](README.md)
