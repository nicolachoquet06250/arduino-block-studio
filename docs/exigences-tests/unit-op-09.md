---
id: "UNIT-OP-09"
titre: "Exigence de test — rejects invalid arithmetic drop locations or undefined symbol operands"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Exigence de test — rejects invalid arithmetic drop locations or undefined symbol operands

## Contexte

Exigence de non-régression pour les blocs arithmétiques +, −, ×, ÷ et % de ArduinoBlock Studio.

## Objectifs

Vérifier le scénario automatisé : rejects invalid arithmetic drop locations or undefined symbol operands.

## Description

### Exigence vérifiable

Le projet doit satisfaire « rejects invalid arithmetic drop locations or undefined symbol operands » sans modifier le comportement des blocs existants. Les opérations scalaires sont typées, composables et intégrées à la simulation et à la génération C++.

### Implémentation du test

- Fichier de test : [`tests/unit/operations.test.ts`](../../tests/unit/operations.test.ts)
- Nom / identification : `rejects invalid arithmetic drop locations or undefined symbol operands`
- Classification : Vitest / unité
- Préconditions : programme de blocs et contexte de test initialisés pour le scénario.
- Résultat attendu : toutes les assertions du scénario passent.

### Traçabilité

Une exigence correspond à un seul scénario nommé du fichier test. Les [SPEC-34 à SPEC-38](../specifications/34-addition.md) décrivent les opérations.

## Contraintes et limites

La simulation ne remplace pas la compilation et l'exécution sur une carte Arduino physique.

## Validation

Exécuter `npm run test:unit` et `npm run test:requirements:check`.

## Références

[`tests/unit/operations.test.ts`](../../tests/unit/operations.test.ts) · [Index des exigences](README.md)
