---
id: "COMP-PINS-01"
titre: "Exigence de test — ouvre les diagnostics et navigue vers les blocs incriminés"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — ouvre les diagnostics et navigue vers les blocs incriminés

## Contexte

L'éditeur Arduino Uno doit signaler les incompatibilités matérielles sans alarme excessive.

## Objectifs

Vérifier : ouvre les diagnostics et navigue vers les blocs incriminés.

## Description

### Exigence vérifiable

**COMP-PINS-01** vérifie une règle du validateur de câblage.

### Scénario de test

- Fichier de test : [`tests/components/pinDiagnostics.test.ts`](../../tests/components/pinDiagnostics.test.ts)
- Nom / identification : `ouvre les diagnostics et navigue vers les blocs incriminés`
- Préconditions : blueprint synthétique ou composants Vue montés.
- Résultat attendu : conforme aux règles décrites dans SPEC-60.

## Contraintes et limites

L'analyse statique ne confirme pas le montage électrique réel.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/60-validation-broches.md) · [Test](../../tests/components/pinDiagnostics.test.ts)
