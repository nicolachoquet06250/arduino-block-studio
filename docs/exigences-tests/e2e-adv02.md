---
id: "E2E-ADV02"
titre: "Exigence de test — E2E-ADV02: new blocks are visible and their conditional modes and units are editable"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — E2E-ADV02: new blocks are visible and their conditional modes and units are editable

## Contexte

La palette affiche dix nouveaux blocs Arduino, dont plusieurs disposent de modes avec des champs conditionnels.

## Objectifs

Garantir leur présence et la visibilité des entrées par mode avec les unités correctes.

## Description

### Exigence vérifiable

Les dix blocs sont accessibles depuis la palette. Les modes aléatoire, micros, EEPROM et I²C affichent exclusivement les entrées nécessaires.

### Implémentation du test

- Fichier de test : [`tests/e2e/advancedBlocks.spec.ts`](../../tests/e2e/advancedBlocks.spec.ts)
- Nom / identification : `E2E-ADV02: new blocks are visible and their conditional modes and units are editable`
- Classification : Playwright desktop Chromium

## Contraintes et limites

La validation navigateur vérifie l'interaction et les libellés, tandis que les tests unitaires vérifient les expressions et le code Arduino.

## Validation

Exécuter `npm run test:e2e:desktop`, `npm run test:requirements:check` et `npm run build`.

## Références

[`blocks.ts`](../../src/data/blocks.ts) · [`BlockFields.vue`](../../src/components/BlockFields.vue) · [Documentation des blocs](../blocks/README.md)
