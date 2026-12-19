---
id: "UNIT-C03"
titre: "Exigence de test — units survive numeric edits and appear alongside nested expressions"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — UNIT-C03: units survive numeric edits and appear alongside nested expressions

## Contexte

Les entrées numériques Arduino peuvent représenter des grandeurs mesurables. L'unité doit être lisible immédiatement à droite du contrôle et ne jamais entrer dans la valeur éditée.

## Objectifs

Les changements de valeur restent numériques, tandis qu'un champ contenant une expression imbriquée et ses éventuels paramètres mesurables conservent leurs suffixes à droite.

## Description

### Exigence vérifiable

Le suffixe d'unité provient des définitions typées, conserve une taille de 10 px comme les légendes et reste hors de l'entrée pour préserver la saisie, les opérations et le code C++.

### Implémentation du test

- Fichier de test : [`tests/components/inputUnits.test.ts`](../../tests/components/inputUnits.test.ts)
- Nom / identification : `UNIT-C03: units survive numeric edits and appear alongside nested expressions`
- Classification : composant Vue, Vitest/jsdom

## Contraintes et limites

Aucune unité ne doit être inférée pour les broches, pourcentages supposés, valeurs PWM ou autres nombres sans dimension explicite.

## Validation

Exécuter `npm run test:components`, `npm run test:requirements:check` et `npm run test:e2e`.

## Références

[`BlockFields.vue`](../../app/components/BlockFields.vue) · [`ExpressionValue.vue`](../../app/components/ExpressionValue.vue) · [`blocks.ts`](../../shared/data/blocks.ts) · [Registre](README.md)
