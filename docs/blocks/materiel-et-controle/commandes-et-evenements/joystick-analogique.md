---
id: "BLOCK-ANALOG-JOYSTICK"
titre: "Bloc — Joystick analogique"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Joystick analogique

## Contexte

Fiche ArduinoBlock Studio pour l'Arduino Uno R3 et son simulateur pédagogique.

## Objectifs

Documenter les modes, les entrées, les sorties et fournir les captures réelles.

**Famille :** Matériel & contrôle  
**Catégorie :** Commandes & événements  
**Identifiant du bloc :** `analog_joystick`

## Description

Lit deux axes analogiques et le bouton actif bas d'un joystick.

## Apparence dans la palette de gauche

![Joystick analogique — palette gauche](images/analog_joystick-palette.png)

## Modes d'utilisation

### x (`x`)

Mode x du bloc.

![Bloc Joystick analogique en mode x](images/analog_joystick-x.png)

**Entrées :** mode (select), xPin (select), yPin (select), buttonPin (select), deadzone (number).

**Sortie :** Expression : entier 0–1023, direction codée 0–4, bool ou angle flottant.

### y (`y`)

Mode y du bloc.

![Bloc Joystick analogique en mode y](images/analog_joystick-y.png)

**Entrées :** mode (select), xPin (select), yPin (select), buttonPin (select), deadzone (number).

**Sortie :** Expression : entier 0–1023, direction codée 0–4, bool ou angle flottant.

### direction (`direction`)

Mode direction du bloc.

![Bloc Joystick analogique en mode direction](images/analog_joystick-direction.png)

**Entrées :** mode (select), xPin (select), yPin (select), buttonPin (select), deadzone (number).

**Sortie :** Expression : entier 0–1023, direction codée 0–4, bool ou angle flottant.

### button (`button`)

Mode button du bloc.

![Bloc Joystick analogique en mode button](images/analog_joystick-button.png)

**Entrées :** mode (select), xPin (select), yPin (select), buttonPin (select), deadzone (number).

**Sortie :** Expression : entier 0–1023, direction codée 0–4, bool ou angle flottant.

### angle (`angle`)

Mode angle du bloc.

![Bloc Joystick analogique en mode angle](images/analog_joystick-angle.png)

**Entrées :** mode (select), xPin (select), yPin (select), buttonPin (select), deadzone (number).

**Sortie :** Expression : entier 0–1023, direction codée 0–4, bool ou angle flottant.

## Contraintes et limites

Les axes sont centrés à 512 ; direction 1=gauche,2=droite,3=haut,4=bas. Zone morte configurable.

## Validation

Vérifier la génération du sketch AVR, la simulation, les tests de compilation WASM et les captures authentiques.

## Références

[Catalogue](../../../../shared/data/blocks.ts) · [Générateur](../../../../app/services/arduinoCode.ts) · [Sommaire](../../README.md)
