---
id: "BLOCK-NONBLOCKING-TIMER"
titre: "Bloc — Temporisateur non bloquant"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Temporisateur non bloquant

## Contexte

Fiche de référence du catalogue ArduinoBlock Studio pour l'Arduino Uno.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Matériel & contrôle  
**Catégorie :** Temps & temporisation  
**Identifiant du bloc :** `nonblocking_timer`

## Description

Déclenche une séquence sans appeler delay().

## Apparence dans la palette de gauche

![Temporisateur non bloquant — palette gauche](images/nonblocking_timer-palette.png)

## Modes d'utilisation

### every (`every`)

Sélectionner le mode `every` dans le champ Mode.

![Bloc Temporisateur non bloquant en mode every](images/nonblocking_timer-every.png)

**Entrées :** mode (select), interval (number).

**Sortie :** Conteneur pour every et after ; reset réinitialise tous les timers.

### after (`after`)

Sélectionner le mode `after` dans le champ Mode.

![Bloc Temporisateur non bloquant en mode after](images/nonblocking_timer-after.png)

**Entrées :** mode (select), interval (number).

**Sortie :** Conteneur pour every et after ; reset réinitialise tous les timers.

### reset (`reset`)

Sélectionner le mode `reset` dans le champ Mode.

![Bloc Temporisateur non bloquant en mode reset](images/nonblocking_timer-reset.png)

**Entrées :** mode (select), interval (number).

**Sortie :** Conteneur pour every et after ; reset réinitialise tous les timers.

## Contraintes et limites

Les durées sont mesurées par millis() et repartent après débordement unsigned long. Aucun timer matériel dédié.

## Validation

Tests de génération du C++ AVR, simulation pédagogique, compilation WASM et captures Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
