---
id: "BLOCK-STEPPER-MOTOR"
titre: "Bloc — Moteur pas à pas (STEP/DIR)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Moteur pas à pas

## Contexte

Fiche ArduinoBlock Studio pour l'Arduino Uno R3 et son simulateur pédagogique.

## Objectifs

Documenter les modes, les entrées, les sorties et fournir les captures réelles.

**Famille :** Matériel & contrôle  
**Catégorie :** Actionneurs & moteurs  
**Identifiant du bloc :** `stepper_motor`

## Description

Pilote un driver A4988/DRV8825 via un pas de déplacement non bloquant.

## Apparence dans la palette de gauche

![Moteur pas à pas (STEP/DIR) — palette gauche](images/stepper_motor-palette.png)

## Modes d'utilisation

### setup (`setup`)

Mode setup du bloc.

![Bloc Moteur pas à pas (STEP/DIR) en mode setup](images/stepper_motor-setup.png)

**Entrées :** mode (select), stepPin (select), dirPin (select), steps (number), speed (number).

**Sortie :** Mode busy : bool, les autres sont des instructions.

### forward (`forward`)

Mode forward du bloc.

![Bloc Moteur pas à pas (STEP/DIR) en mode forward](images/stepper_motor-forward.png)

**Entrées :** mode (select), stepPin (select), dirPin (select), steps (number), speed (number).

**Sortie :** Mode busy : bool, les autres sont des instructions.

### backward (`backward`)

Mode backward du bloc.

![Bloc Moteur pas à pas (STEP/DIR) en mode backward](images/stepper_motor-backward.png)

**Entrées :** mode (select), stepPin (select), dirPin (select), steps (number), speed (number).

**Sortie :** Mode busy : bool, les autres sont des instructions.

### position (`position`)

Mode position du bloc.

![Bloc Moteur pas à pas (STEP/DIR) en mode position](images/stepper_motor-position.png)

**Entrées :** mode (select), stepPin (select), dirPin (select), steps (number), speed (number).

**Sortie :** Mode busy : bool, les autres sont des instructions.

### speed (`speed`)

Mode speed du bloc.

![Bloc Moteur pas à pas (STEP/DIR) en mode speed](images/stepper_motor-speed.png)

**Entrées :** mode (select), stepPin (select), dirPin (select), steps (number), speed (number).

**Sortie :** Mode busy : bool, les autres sont des instructions.

### stop (`stop`)

Mode stop du bloc.

![Bloc Moteur pas à pas (STEP/DIR) en mode stop](images/stepper_motor-stop.png)

**Entrées :** mode (select), stepPin (select), dirPin (select), steps (number), speed (number).

**Sortie :** Mode busy : bool, les autres sont des instructions.

### busy (`busy`)

Mode busy du bloc.

![Bloc Moteur pas à pas (STEP/DIR) en mode busy](images/stepper_motor-busy.png)

**Entrées :** mode (select), stepPin (select), dirPin (select), steps (number), speed (number).

**Sortie :** Mode busy : bool, les autres sont des instructions.

## Contraintes et limites

Un seul moteur piloté ; le driver et l'alimentation sont externes, ENABLE et accélération ne sont pas pris en charge.

## Validation

Vérifier la génération du sketch AVR, la simulation, les tests de compilation WASM et les captures authentiques.

## Références

[Catalogue](../../../../shared/data/blocks.ts) · [Générateur](../../../../app/services/arduinoCode.ts) · [Sommaire](../../README.md)
