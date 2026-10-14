---
id: "COMP-OP-03"
titre: "Exigence de test — component: dropping an arithmetic block on a scalar input builds a nested editor"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Exigence de test — component: dropping an arithmetic block on a scalar input builds a nested editor

## Contexte

Exigence de non-régression pour les blocs arithmétiques +, −, ×, ÷ et % de ArduinoBlock Studio.

## Objectifs

Vérifier le scénario automatisé : component: dropping an arithmetic block on a scalar input builds a nested editor.

## Description

### Exigence vérifiable

Le projet doit satisfaire « component: dropping an arithmetic block on a scalar input builds a nested editor » sans modifier le comportement des blocs existants. Les opérations scalaires sont typées, composables et intégrées à la simulation et à la génération C++.

### Implémentation du test

- Fichier de test : [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- Nom / identification : `component: dropping an arithmetic block on a scalar input builds a nested editor`
- Classification : Vitest / composant
- Préconditions : programme de blocs et contexte de test initialisés pour le scénario.
- Résultat attendu : toutes les assertions du scénario passent.

### Traçabilité

Une exigence correspond à un seul scénario nommé du fichier test. Les [SPEC-34 à SPEC-38](../specifications/34-addition.md) décrivent les opérations.

## Contraintes et limites

La simulation ne remplace pas la compilation et l'exécution sur une carte Arduino physique.

## Validation

Exécuter `npm run test:components` et `npm run test:requirements:check`.

## Références

[`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts) · [Index des exigences](README.md)
