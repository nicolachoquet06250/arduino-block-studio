---
id: "LCD-COMP-01"
titre: "Exigence — LCD-COMP-01: the LCD preview reads the reactive character grid and backlight control"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — LCD-COMP-01: the LCD preview reads the reactive character grid and backlight control

## Contexte

Extension LCD avancée d'ArduinoBlock Studio.

## Objectifs

Vérifier le comportement explicite du cas LCD-COMP-01: the LCD preview reads the reactive character grid and backlight control.

## Description

- Nom / identification : `LCD-COMP-01: the LCD preview reads the reactive character grid and backlight control`
- Fichier de test : [`tests/components/lcdPreview.test.ts`](../../tests/components/lcdPreview.test.ts)

## Contraintes et limites

Le simulateur est pédagogique, la compilation WebAssembly est réelle uniquement pour le test E2E.

## Validation

`npm run test:unit` ; identifiant distinct pour assurer la traçabilité.

## Références

- [Pilote LCD avancé](../../src/services/lcdAdvanced.ts)
- [Simulateur](../../src/stores/simulator.ts)
