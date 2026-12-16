---
id: "BLOCK-LOOP-CONTROL"
titre: "Bloc — Contrôle de boucle"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Contrôle de boucle

## Contexte

Fiche de référence du catalogue ArduinoBlock Studio pour l'Arduino Uno.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Programmation & logique  
**Catégorie :** Boucles  
**Identifiant du bloc :** `loop_control`

## Description

Modifie la progression de la boucle for ou while active.

## Apparence dans la palette de gauche

![Contrôle de boucle — palette gauche](images/loop_control-palette.png)

## Modes d'utilisation

### break (`break`)

Sélectionner le mode `break` dans le champ Mode.

![Bloc Contrôle de boucle en mode break](images/loop_control-break.png)

**Entrées :** mode (select).

**Sortie :** Instruction de contrôle.

### continue (`continue`)

Sélectionner le mode `continue` dans le champ Mode.

![Bloc Contrôle de boucle en mode continue](images/loop_control-continue.png)

**Entrées :** mode (select).

**Sortie :** Instruction de contrôle.

## Contraintes et limites

Utilisable exclusivement dans une boucle. Le simulateur gère les boucles imbriquées.

## Validation

Tests de génération du C++ AVR, simulation pédagogique, compilation WASM et captures Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
