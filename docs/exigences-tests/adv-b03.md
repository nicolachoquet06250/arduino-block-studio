---
id: "ADV-B03"
titre: "Exigence de test — ADV-B03: simulates arrays, EEPROM persistence, I2C, random values and serial bytes"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — ADV-B03: simulates arrays, EEPROM persistence, I2C, random values and serial bytes

## Contexte

ArduinoBlock Studio introduit dix nouveaux blocs Arduino compatibles avec les expressions et les instructions existantes.

## Objectifs

Le simulateur reproduit les tableaux, l'EEPROM non volatile, le bus I²C virtuel, les valeurs aléatoires et les octets série.

## Description

### Exigence vérifiable

Le cas `ADV-B03` doit rester reproductible dans les suites Vitest et prévenir les régressions lors d'une évolution du catalogue.

### Implémentation du test

- Fichier de test : [`tests/unit/advancedArduinoBlocks.test.ts`](../../tests/unit/advancedArduinoBlocks.test.ts)
- Nom / identification : `ADV-B03: simulates arrays, EEPROM persistence, I2C, random values and serial bytes`
- Classification : test unitaire Vitest

## Contraintes et limites

La simulation I²C utilise un modèle virtuel et ne remplace pas l'exécution électrique d'un périphérique réel. La mesure pulseIn ne peut pas échantillonner les fronts matériels dans le navigateur.

## Validation

Exécuter `npm run test:unit`, `npm run test:requirements:check` et `npm run build`.

## Références

[`blocks.ts`](../../src/data/blocks.ts) · [`arduinoCode.ts`](../../src/services/arduinoCode.ts) · [`simulator.ts`](../../src/stores/simulator.ts)
