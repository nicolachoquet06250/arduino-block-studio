---
id: "LCD-UNIT-05"
titre: "Exigence — LCD-UNIT-05: LCD glyphs, scroll, zones, cursor and indicators change observable simulator state"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — LCD-UNIT-05: LCD glyphs, scroll, zones, cursor and indicators change observable simulator state

## Contexte

Extension LCD avancée d'ArduinoBlock Studio.

## Objectifs

Vérifier le comportement explicite du cas LCD-UNIT-05: LCD glyphs, scroll, zones, cursor and indicators change observable simulator state.

## Description

- Nom / identification : `LCD-UNIT-05: LCD glyphs, scroll, zones, cursor and indicators change observable simulator state`
- Fichier de test : [`tests/unit/lcdAdvanced.test.ts`](../../tests/unit/lcdAdvanced.test.ts)

## Contraintes et limites

Le simulateur est pédagogique, la compilation WebAssembly est réelle uniquement pour le test E2E.

## Validation

`npm run test:unit` ; identifiant distinct pour assurer la traçabilité.

## Références

- [Pilote LCD avancé](../../src/services/lcdAdvanced.ts)
- [Simulateur](../../src/stores/simulator.ts)
