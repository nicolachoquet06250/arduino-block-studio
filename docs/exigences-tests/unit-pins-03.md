---
id: "UNIT-PINS-03"
titre: "Exigence de test — détecte les broches SPI réservées aux NeoPixel et aux autres transferts SPI"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — détecte les broches SPI réservées aux NeoPixel et aux autres transferts SPI

## Contexte

L'éditeur Arduino Uno doit signaler les incompatibilités matérielles sans alarme excessive.

## Objectifs

Vérifier : détecte les broches SPI réservées aux NeoPixel et aux autres transferts SPI.

## Description

### Exigence vérifiable

**UNIT-PINS-03** vérifie une règle du validateur de câblage.

### Scénario de test

- Fichier de test : [`tests/unit/pinDiagnostics.test.ts`](../../tests/unit/pinDiagnostics.test.ts)
- Nom / identification : `détecte les broches SPI réservées aux NeoPixel et aux autres transferts SPI`
- Préconditions : blueprint synthétique ou composants Vue montés.
- Résultat attendu : conforme aux règles décrites dans SPEC-60.

## Contraintes et limites

L'analyse statique ne confirme pas le montage électrique réel.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/60-validation-broches.md) · [Test](../../tests/unit/pinDiagnostics.test.ts)
