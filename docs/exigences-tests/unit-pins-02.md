---
id: "UNIT-PINS-02"
titre: "Exigence de test — signale un conflit entre servomoteur et GPIO sur D9"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — signale un conflit entre servomoteur et GPIO sur D9

## Contexte

L'éditeur Arduino Uno doit signaler les incompatibilités matérielles sans alarme excessive.

## Objectifs

Vérifier : signale un conflit entre servomoteur et GPIO sur D9.

## Description

### Exigence vérifiable

**UNIT-PINS-02** vérifie une règle du validateur de câblage.

### Scénario de test

- Fichier de test : [`tests/unit/pinDiagnostics.test.ts`](../../tests/unit/pinDiagnostics.test.ts)
- Nom / identification : `signale un conflit entre servomoteur et GPIO sur D9`
- Préconditions : blueprint synthétique ou composants Vue montés.
- Résultat attendu : conforme aux règles décrites dans SPEC-60.

## Contraintes et limites

L'analyse statique ne confirme pas le montage électrique réel.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/60-validation-broches.md) · [Test](../../tests/unit/pinDiagnostics.test.ts)
