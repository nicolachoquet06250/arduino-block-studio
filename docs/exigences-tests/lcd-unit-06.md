---
id: "LCD-UNIT-06"
titre: "Exigence — LCD-UNIT-06: strings are escaped and all advanced blocks can be used without explicit setup"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — LCD-UNIT-06: strings are escaped and all advanced blocks can be used without explicit setup

## Contexte

Extension LCD avancée d'ArduinoBlock Studio.

## Objectifs

Vérifier le comportement explicite du cas LCD-UNIT-06: strings are escaped and all advanced blocks can be used without explicit setup.

## Description

- Nom / identification : `LCD-UNIT-06: strings are escaped and all advanced blocks can be used without explicit setup`
- Fichier de test : [`tests/unit/lcdAdvanced.test.ts`](../../tests/unit/lcdAdvanced.test.ts)

## Contraintes et limites

Le simulateur est pédagogique, la compilation WebAssembly est réelle uniquement pour le test E2E.

## Validation

`npm run test:unit` ; identifiant distinct pour assurer la traçabilité.

## Références

- [Pilote LCD avancé](../../src/services/lcdAdvanced.ts)
- [Simulateur](../../src/stores/simulator.ts)
