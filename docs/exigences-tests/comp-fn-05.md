---
id: "COMP-FN-05"
titre: "Exigence de test — component: parameter definition offers Arduino types and nested usage selects declared parameters"
type: specification
statut: implémenté
mise_a_jour: 2026-10-15
---

# Exigence de test — component: parameter definition offers Arduino types and nested usage selects declared parameters

## Contexte

Contrôle de non-régression du bloc Param, de ses types Arduino, de l'utilisation en valeur et du bloc Return.

## Objectifs

Valider : component: parameter definition offers Arduino types and nested usage selects declared parameters.

## Description

### Exigence vérifiable

Le scénario « component: parameter definition offers Arduino types and nested usage selects declared parameters » doit respecter le contrat Param en définition/utilisation implicites et/ou l'absence de retour C++ redondant.

### Implémentation du test

- Fichier de test : [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- Nom / identification : `component: parameter definition offers Arduino types and nested usage selects declared parameters`
- Classification : Vitest / composant
- Préconditions : workspace initialisé et fonctions créées selon le scénario.
- Résultat attendu : toutes les assertions réussissent.

### Traçabilité

Une exigence, un test et son code associé. Voir [SPEC-42](../specifications/42-return.md), [SPEC-43](../specifications/43-param.md) et [SPEC-44](../specifications/44-param-en-valeur.md).

## Contraintes et limites

Les tests vérifient la génération C++ et le simulateur pédagogique, sans compiler sur une carte Arduino physique.

## Validation

Exécuter `npm run test:components` et `npm run test:requirements:check`.

## Références

[`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts) · [Index des exigences](README.md)
