---
id: "COMP-OP-02"
titre: "Exigence de test — component: nested arithmetic references keep declared variable selection locked"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Exigence de test — component: nested arithmetic references keep declared variable selection locked

## Contexte

Exigence de non-régression pour les blocs arithmétiques +, −, ×, ÷ et % de ArduinoBlock Studio.

## Objectifs

Vérifier le scénario automatisé : component: nested arithmetic references keep declared variable selection locked.

## Description

### Exigence vérifiable

Le projet doit satisfaire « component: nested arithmetic references keep declared variable selection locked » sans modifier le comportement des blocs existants. Les opérations scalaires sont typées, composables et intégrées à la simulation et à la génération C++.

### Implémentation du test

- Fichier de test : [`tests/components/interactions.test.ts`](../../tests/components/interactions.test.ts)
- Nom / identification : `component: nested arithmetic references keep declared variable selection locked`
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
