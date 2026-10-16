---
id: "E2E-C08"
titre: "Exigence de test — browser compiles new EEPROM I2C array and math blocks for Uno"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — browser compiles new EEPROM I2C array and math blocks for Uno

## Contexte

Un sketch exploitant EEPROM, Wire, les tableaux et les opérations doit compiler réellement dans le navigateur avec le toolchain AVR WASM intégré.

## Objectifs

Valider la compilation Arduino Uno réelle, pas uniquement la génération du texte du sketch.

## Description

### Réalisation automatisée

- Fichier de test : [`tests/e2e/compiler.spec.ts`](../../tests/e2e/compiler.spec.ts)
- Nom / identification : `browser compiles new EEPROM I2C array and math blocks for Uno`
- Identifiant : `E2E-C08`
- Niveau : Playwright E2E avec compilation AVR réelle
- Préconditions : Chromium, assets AVR WASM et interface Vue
- Résultat attendu : firmware Intel HEX produit, action de téléchargement disponible

## Contraintes et limites

Ce scénario vérifie la compilation sur Arduino Uno, pas le fonctionnement d'un périphérique matériel.

## Validation

Exécuter `npm run test:e2e` et vérifier la CI.

## Références

[Test](../../tests/e2e/compiler.spec.ts) · [SPEC-51](../specifications/51-dix-nouveaux-blocs-arduino.md) · [Registre](README.md)
