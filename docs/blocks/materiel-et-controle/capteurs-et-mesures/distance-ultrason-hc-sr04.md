---
id: "BLOCK-ULTRASONIC-DISTANCE"
titre: "Bloc — Distance ultrason HC-SR04"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Distance ultrason HC-SR04

## Contexte

Fiche de référence du catalogue ArduinoBlock Studio pour l'Arduino Uno.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Matériel & contrôle  
**Catégorie :** Capteurs & mesures  
**Identifiant du bloc :** `ultrasonic_distance`

## Description

Mesure la distance avec un HC-SR04 sur TRIG et ECHO.

## Apparence dans la palette de gauche

![Distance ultrason HC-SR04 — palette gauche](images/ultrasonic_distance-palette.png)

## Modes d'utilisation

### cm (`cm`)

Sélectionner le mode `cm` dans le champ Mode.

![Bloc Distance ultrason HC-SR04 en mode cm](images/ultrasonic_distance-cm.png)

**Entrées :** mode (select), trig (select), echo (select), timeout (number).

**Sortie :** Expression long donnant la distance demandée.

### mm (`mm`)

Sélectionner le mode `mm` dans le champ Mode.

![Bloc Distance ultrason HC-SR04 en mode mm](images/ultrasonic_distance-mm.png)

**Entrées :** mode (select), trig (select), echo (select), timeout (number).

**Sortie :** Expression long donnant la distance demandée.

### inches (`inches`)

Sélectionner le mode `inches` dans le champ Mode.

![Bloc Distance ultrason HC-SR04 en mode inches](images/ultrasonic_distance-inches.png)

**Entrées :** mode (select), trig (select), echo (select), timeout (number).

**Sortie :** Expression long donnant la distance demandée.

## Contraintes et limites

Sans écho, le résultat est 0. pulseIn peut bloquer jusqu'au timeout. La simulation utilise une distance virtuelle en centimètres.

## Validation

Tests de génération du C++ AVR, simulation pédagogique, compilation WASM et captures Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
