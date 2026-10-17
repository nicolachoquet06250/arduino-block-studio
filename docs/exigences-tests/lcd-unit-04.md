---
id: "LCD-UNIT-04"
titre: "Exigence — LCD-UNIT-04: LCD menus and pages expose integer expression values and preserve navigation state"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — LCD-UNIT-04: LCD menus and pages expose integer expression values and preserve navigation state

## Contexte

Extension LCD avancée d'ArduinoBlock Studio.

## Objectifs

Vérifier le comportement explicite du cas LCD-UNIT-04: LCD menus and pages expose integer expression values and preserve navigation state.

## Description

- Nom / identification : `LCD-UNIT-04: LCD menus and pages expose integer expression values and preserve navigation state`
- Fichier de test : [`tests/unit/lcdAdvanced.test.ts`](../../tests/unit/lcdAdvanced.test.ts)

## Contraintes et limites

Le simulateur est pédagogique, la compilation WebAssembly est réelle uniquement pour le test E2E.

## Validation

`npm run test:unit` ; identifiant distinct pour assurer la traçabilité.

## Références

- [Pilote LCD avancé](../../src/services/lcdAdvanced.ts)
- [Simulateur](../../src/stores/simulator.ts)
