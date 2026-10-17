---
id: "SPEC-53"
titre: "Switch protégé et six fonctionnalités Arduino"
type: specification
statut: en cours
mise_a_jour: 2026-10-17
---

# Switch protégé et six fonctionnalités Arduino

## Contexte

ArduinoBlock Studio dispose de Switch/Case, de la compilation AVR WebAssembly et d'un simulateur pédagogique.

## Objectifs

Refuser tout enfant autre que case/default dans switch ; implémenter convertisseur typé, joystick analogique, encodeur rotatif, moteur pas à pas, LED RGB WS2812 et machine à états.

## Description

Spécification de travail de la branche dédiée et de sa PR ouverte avant les changements fonctionnels.

## Contraintes et limites

Uno ATmega328P, compatibilité compilateur WebAssembly, typage des expressions, captures réelles de chaque mode et documentation par bloc.

## Validation

Tests unitaires, composants, Playwright, compilation AVR réelle et CI entièrement verte avant merge.

## Références

[Instructions](../../AGENTS.md) · [Catalogue](../blocks/README.md)
