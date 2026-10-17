---
id: "BITWISE-DND-01"
titre: "Exigence — Opération bit à bit dans la valeur d'une variable"
type: specification
statut: en cours
mise_a_jour: 2026-10-17
---

# Opération bit à bit dans la valeur d'une variable

## Contexte

Les blocs ET/OU bit à bit produisent actuellement une valeur C++ non signée, ce qui empêche leur dépôt sur certaines variables numériques.

## Objectifs

Rendre les expressions bit à bit glissables sur les champs numériques des variables tout en conservant la validation des types et la compilation Arduino Uno.

## Description

Le correctif doit préserver les modes ET et OU, les valeurs numériques, la simulation et la génération C++.

## Contraintes et limites

Aucune conversion implicite ne doit permettre d'utiliser une expression entière comme un booléen ou de contourner la validation des références typées.

## Validation

Tests unitaires et E2E de glisser-déposer, tests de génération C++, CI complète.

## Références

[Bloc](../blocks/bitwise_logic.md) · [Workspace](../../src/stores/workspace.ts)
