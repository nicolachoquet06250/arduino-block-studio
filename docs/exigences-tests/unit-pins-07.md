---
id: "UNIT-PINS-07"
titre: "Exigence de test — avertit des conflits Timer1 Servo et PWM sans fausse panne pour les broches dynamiques"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — avertit des conflits Timer1 Servo et PWM sans fausse panne pour les broches dynamiques

## Contexte

L'éditeur Arduino Uno doit signaler les incompatibilités matérielles sans alarme excessive.

## Objectifs

Vérifier : avertit des conflits Timer1 Servo et PWM sans fausse panne pour les broches dynamiques.

## Description

### Exigence vérifiable

**UNIT-PINS-07** vérifie une règle du validateur de câblage.

### Scénario de test

- Fichier de test : [`tests/unit/pinDiagnostics.test.ts`](../../tests/unit/pinDiagnostics.test.ts)
- Nom / identification : `avertit des conflits Timer1 Servo et PWM sans fausse panne pour les broches dynamiques`
- Préconditions : blueprint synthétique ou composants Vue montés.
- Résultat attendu : conforme aux règles décrites dans SPEC-60.

## Contraintes et limites

L'analyse statique ne confirme pas le montage électrique réel.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/60-validation-broches.md) · [Test](../../tests/unit/pinDiagnostics.test.ts)
