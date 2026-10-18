---
id: "UNIT-PINS-01"
titre: "Exigence de test — tolère plusieurs écritures sur une même sortie et plusieurs lectures sur une même entrée"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — tolère plusieurs écritures sur une même sortie et plusieurs lectures sur une même entrée

## Contexte

L'éditeur Arduino Uno doit signaler les incompatibilités matérielles sans alarme excessive.

## Objectifs

Vérifier : tolère plusieurs écritures sur une même sortie et plusieurs lectures sur une même entrée.

## Description

### Exigence vérifiable

**UNIT-PINS-01** vérifie une règle du validateur de câblage.

### Scénario de test

- Fichier de test : [`tests/unit/pinDiagnostics.test.ts`](../../tests/unit/pinDiagnostics.test.ts)
- Nom / identification : `tolère plusieurs écritures sur une même sortie et plusieurs lectures sur une même entrée`
- Préconditions : blueprint synthétique ou composants Vue montés.
- Résultat attendu : conforme aux règles décrites dans SPEC-60.

## Contraintes et limites

L'analyse statique ne confirme pas le montage électrique réel.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/60-validation-broches.md) · [Test](../../tests/unit/pinDiagnostics.test.ts)
