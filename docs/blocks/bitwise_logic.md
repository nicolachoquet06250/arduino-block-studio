---
id: "BLOCK-BITWISE-LOGIC"
titre: "Bloc — Logique bit à bit (| et &)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Logique bit à bit (| et &)

## Contexte

Fiche de référence du catalogue ArduinoBlock Studio pour l'Arduino Uno.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Catégorie :** Opérations  
**Identifiant du bloc :** `bitwise_logic`

## Description

Calcule le OU (|) ou le ET (&) binaire de deux entiers, bit par bit.

## Apparence dans la palette de gauche

![Logique bit à bit (| et &) — palette gauche](images/bitwise_logic-palette.png)

## Modes d'utilisation

### or (`or`)

Sélectionner le mode `or` dans le champ Mode.

![Bloc Logique bit à bit (| et &) en mode or](images/bitwise_logic-or.png)

**Entrées :** mode (select), left (number), right (number).

**Sortie :** Expression unsigned long.

### and (`and`)

Sélectionner le mode `and` dans le champ Mode.

![Bloc Logique bit à bit (| et &) en mode and](images/bitwise_logic-and.png)

**Entrées :** mode (select), left (number), right (number).

**Sortie :** Expression unsigned long.

## Contraintes et limites

Différent des opérations booléennes && et || : chaque bit est traité indépendamment.

## Validation

Tests de génération du C++ AVR, simulation pédagogique, compilation WASM et captures Playwright.

## Références

- [Catalogue de blocs](../../src/data/blocks.ts)
- [Générateur Arduino C++](../../src/services/arduinoCode.ts)
- [Index de la documentation](README.md)
