---
id: "SPEC-LCD-HELLO-WORLD-EXAMPLE"
titre: "Exemple Hello World sur écran LCD I²C"
type: specification
statut: en cours
mise_a_jour: 2026-10-17
---

# Exemple Hello World sur écran LCD I²C

## Contexte

Le catalogue inclut le pilote `lcd_i2c` et un aperçu LCD en simulation. Le menu Exemples ne présente pas de programme de démarrage LCD.

## Objectifs

Fournir un exemple sélectionnable « Hello World LCD » qui initialise le LCD 16 × 2 à l’adresse 0x27 et écrit « Hello World » sur la première ligne.

## Description

Le programme est chargé par `createExample('lcd_hello_world')` depuis le menu Exemples et utilise les blocs `setup`, `lcd_i2c` (begin, cursor, print) et `loop`. L’écriture unique dans Setup évite tout effacement ou clignotement récurrent.

## Contraintes et limites

Suppose un LCD compatible HD44780 avec adaptateur PCF8574 à l’adresse I²C 0x27 (39), 16 colonnes et deux lignes. La simulation est pédagogique ; sur matériel réel le câblage SDA/SCL et l’adresse doivent correspondre à l’écran.

## Validation

Vérifier le chargement dans le menu, l’arbre des blocs, le C++ généré, la sortie dans l’aperçu et l’absence de réécriture en boucle.

## Références

`shared/data/examples.ts` · `shared/types/blocks.ts` · `app/components/AppHeader.vue` · `app/services/arduinoCode.ts` · `app/stores/simulator.ts`
