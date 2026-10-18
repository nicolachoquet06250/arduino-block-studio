---
id: "UNIT-PINS-04"
titre: "Exigence de test — détecte les entrées analogiques incompatibles avec les broches réservées I²C"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — détecte les entrées analogiques incompatibles avec les broches réservées I²C

## Contexte

L'éditeur Arduino Uno doit signaler les incompatibilités matérielles sans alarme excessive.

## Objectifs

Vérifier : détecte les entrées analogiques incompatibles avec les broches réservées I²C.

## Description

### Exigence vérifiable

**UNIT-PINS-04** vérifie une règle du validateur de câblage.

### Scénario de test

- Fichier de test : [`tests/unit/pinDiagnostics.test.ts`](../../tests/unit/pinDiagnostics.test.ts)
- Nom / identification : `détecte les entrées analogiques incompatibles avec les broches réservées I²C`
- Préconditions : blueprint synthétique ou composants Vue montés.
- Résultat attendu : conforme aux règles décrites dans SPEC-60.

## Contraintes et limites

L'analyse statique ne confirme pas le montage électrique réel.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/60-validation-broches.md) · [Test](../../tests/unit/pinDiagnostics.test.ts)
