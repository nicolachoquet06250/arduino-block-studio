---
id: "SPEC53-E01"
titre: "Exigence de test — Uno WASM compiles joystick encoder stepper NeoPixel converter and state machine"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — Uno WASM compiles joystick encoder stepper NeoPixel converter and state machine

## Contexte

Nouveaux blocs Arduino Uno, génération C++ AVR et contrôles d'imbrication.

## Objectifs

Vérifier « Uno WASM compiles joystick encoder stepper NeoPixel converter and state machine » automatiquement.

## Description

- Fichier de test : [`tests/e2e/compiler.spec.ts`](../../tests/e2e/compiler.spec.ts)
- Nom / identification : `Uno WASM compiles joystick encoder stepper NeoPixel converter and state machine`
- Identifiant : `SPEC53-E01`
- Niveau : Playwright compilation AVR WASM
- Préconditions : stores Pinia isolés ou navigateur Chromium
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

Le simulateur ne remplace pas une vérification électrique sur la carte réelle.

## Validation

Exécuter les commandes GitHub Actions avant toute fusion.

## Références

[Test](../../tests/e2e/compiler.spec.ts) · [Blocs](../blocks/README.md) · [Spécification](../specifications/53-switch-guard-six-blocks.md)
