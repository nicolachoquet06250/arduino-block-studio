---
id: "BLOCK-DC-MOTOR"
titre: "Bloc — Moteur DC (pont en H)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Moteur DC (pont en H)

## Contexte

Fiche de référence du catalogue ArduinoBlock Studio pour l'Arduino Uno.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Matériel & contrôle  
**Catégorie :** Actionneurs & moteurs  
**Identifiant du bloc :** `dc_motor`

## Description

Contrôle un moteur DC à travers un pont en H.

## Apparence dans la palette de gauche

![Moteur DC (pont en H) — palette gauche](images/dc_motor-palette.png)

## Modes d'utilisation

### forward (`forward`)

Sélectionner le mode `forward` dans le champ Mode.

![Bloc Moteur DC (pont en H) en mode forward](images/dc_motor-forward.png)

**Entrées :** mode (select), in1 (select), in2 (select), pwm (select), speed (number).

**Sortie :** Instruction agissant sur IN1, IN2 et PWM.

### reverse (`reverse`)

Sélectionner le mode `reverse` dans le champ Mode.

![Bloc Moteur DC (pont en H) en mode reverse](images/dc_motor-reverse.png)

**Entrées :** mode (select), in1 (select), in2 (select), pwm (select), speed (number).

**Sortie :** Instruction agissant sur IN1, IN2 et PWM.

### coast (`coast`)

Sélectionner le mode `coast` dans le champ Mode.

![Bloc Moteur DC (pont en H) en mode coast](images/dc_motor-coast.png)

**Entrées :** mode (select), in1 (select), in2 (select), pwm (select), speed (number).

**Sortie :** Instruction agissant sur IN1, IN2 et PWM.

### brake (`brake`)

Sélectionner le mode `brake` dans le champ Mode.

![Bloc Moteur DC (pont en H) en mode brake](images/dc_motor-brake.png)

**Entrées :** mode (select), in1 (select), in2 (select), pwm (select), speed (number).

**Sortie :** Instruction agissant sur IN1, IN2 et PWM.

### speed (`speed`)

Sélectionner le mode `speed` dans le champ Mode.

![Bloc Moteur DC (pont en H) en mode speed](images/dc_motor-speed.png)

**Entrées :** mode (select), in1 (select), in2 (select), pwm (select), speed (number).

**Sortie :** Instruction agissant sur IN1, IN2 et PWM.

## Contraintes et limites

Le moteur ne doit jamais être connecté directement à une broche Arduino. Pour TB6612, STBY doit être au niveau HIGH.

## Validation

Tests de génération du C++ AVR, simulation pédagogique, compilation WASM et captures Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
