---
id: "UNIT-PINS-06"
titre: "Exigence de test — inclut les lectures intégrées dans des expressions imbriquées"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — inclut les lectures intégrées dans des expressions imbriquées

## Contexte

L'éditeur Arduino Uno doit signaler les incompatibilités matérielles sans alarme excessive.

## Objectifs

Vérifier : inclut les lectures intégrées dans des expressions imbriquées.

## Description

### Exigence vérifiable

**UNIT-PINS-06** vérifie une règle du validateur de câblage.

### Scénario de test

- Fichier de test : [`tests/unit/pinDiagnostics.test.ts`](../../tests/unit/pinDiagnostics.test.ts)
- Nom / identification : `inclut les lectures intégrées dans des expressions imbriquées`
- Préconditions : blueprint synthétique ou composants Vue montés.
- Résultat attendu : conforme aux règles décrites dans SPEC-60.

## Contraintes et limites

L'analyse statique ne confirme pas le montage électrique réel.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/60-validation-broches.md) · [Test](../../tests/unit/pinDiagnostics.test.ts)
