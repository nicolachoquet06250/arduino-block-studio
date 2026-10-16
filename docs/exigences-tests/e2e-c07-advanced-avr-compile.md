---
id: "E2E-C07"
titre: "Exigence de test — E2E-C07: browser compiles EEPROM and I2C blocks to real Arduino Uno firmware"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — E2E-C07: browser compiles EEPROM and I2C blocks to real Arduino Uno firmware

## Contexte

Le compilateur Arduino Uno intégré au navigateur doit accepter le nouveau C++ pour EEPROM, Wire I²C et tableaux.

## Objectifs

Vérifier une véritable compilation firmware sur la chaîne AVR WebAssembly et non uniquement la présence de fragments C++.

## Description

### Exigence vérifiable

Un sketch combinant écriture EEPROM, transmission I²C et tableau statique produit une compilation réussie avec un firmware Intel HEX téléchargeable.

### Implémentation du test

- Fichier de test : [`tests/e2e/compiler.spec.ts`](../../tests/e2e/compiler.spec.ts)
- Nom / identification : `E2E-C07: browser compiles EEPROM and I2C blocks to real Arduino Uno firmware`
- Classification : Playwright desktop Chromium / compilation AVR-GCC WebAssembly

## Contraintes et limites

La compilation atteste de la compatibilité du firmware, pas du comportement d'un périphérique matériel réel ; le modèle pédagogique du simulateur est distinct.

## Validation

Exécuter `npm run build`, `npm run test:e2e:desktop` et `npm run test:requirements:check`.

## Références

[`arduinoCode.ts`](../../src/services/arduinoCode.ts) · [`firmwareCompiler.ts`](../../src/services/firmwareCompiler.ts) · [Documentation des blocs](../blocks/README.md)
