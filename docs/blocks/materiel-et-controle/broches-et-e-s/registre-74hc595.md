---
id: "BLOCK-SHIFT-REGISTER"
titre: "Bloc — Registre 74HC595"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Registre 74HC595

## Contexte

Fiche de référence du catalogue ArduinoBlock Studio pour l'Arduino Uno.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Matériel & contrôle  
**Catégorie :** Broches & E/S  
**Identifiant du bloc :** `shift_register`

## Description

Pilote un registre 74HC595 à 8 sorties via trois broches.

## Apparence dans la palette de gauche

![Registre 74HC595 — palette gauche](images/shift_register-palette.png)

## Modes d'utilisation

### write (`write`)

Sélectionner le mode `write` dans le champ Mode.

![Bloc Registre 74HC595 en mode write](images/shift_register-write.png)

**Entrées :** mode (select), dataPin (select), clockPin (select), latchPin (select), value (number), index (number).

**Sortie :** Aucune sortie ; un octet d'état est conservé pour le registre.

### set (`set`)

Sélectionner le mode `set` dans le champ Mode.

![Bloc Registre 74HC595 en mode set](images/shift_register-set.png)

**Entrées :** mode (select), dataPin (select), clockPin (select), latchPin (select), value (number), index (number).

**Sortie :** Aucune sortie ; un octet d'état est conservé pour le registre.

### clear (`clear`)

Sélectionner le mode `clear` dans le champ Mode.

![Bloc Registre 74HC595 en mode clear](images/shift_register-clear.png)

**Entrées :** mode (select), dataPin (select), clockPin (select), latchPin (select), value (number), index (number).

**Sortie :** Aucune sortie ; un octet d'état est conservé pour le registre.

### reset (`reset`)

Sélectionner le mode `reset` dans le champ Mode.

![Bloc Registre 74HC595 en mode reset](images/shift_register-reset.png)

**Entrées :** mode (select), dataPin (select), clockPin (select), latchPin (select), value (number), index (number).

**Sortie :** Aucune sortie ; un octet d'état est conservé pour le registre.

## Contraintes et limites

Une seule chaîne virtuelle de huit sorties est gérée ; plusieurs registres sur des broches différentes ne disposent pas d'états isolés.

## Validation

Tests de génération du C++ AVR, simulation pédagogique, compilation WASM et captures Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
