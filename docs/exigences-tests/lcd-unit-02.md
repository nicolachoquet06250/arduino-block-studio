---
id: "LCD-UNIT-02"
titre: "Exigence — LCD-UNIT-02: each LCD mode emits native HD44780 commands without ignored placeholders"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — LCD-UNIT-02: each LCD mode emits native HD44780 commands without ignored placeholders

## Contexte

Extension LCD avancée d'ArduinoBlock Studio.

## Objectifs

Vérifier le comportement explicite du cas LCD-UNIT-02: each LCD mode emits native HD44780 commands without ignored placeholders.

## Description

- Nom / identification : `LCD-UNIT-02: each LCD mode emits native HD44780 commands without ignored placeholders`
- Fichier de test : [`tests/unit/lcdAdvanced.test.ts`](../../tests/unit/lcdAdvanced.test.ts)

## Contraintes et limites

Le simulateur est pédagogique, la compilation WebAssembly est réelle uniquement pour le test E2E.

## Validation

`npm run test:unit` ; identifiant distinct pour assurer la traçabilité.

## Références

- [Pilote LCD avancé](../../src/services/lcdAdvanced.ts)
- [Simulateur](../../src/stores/simulator.ts)
