---
id: "BLOCK-SWITCH-BRANCH"
titre: "Bloc — Cas (case / default)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Cas (case / default)

## Contexte

Fiche de référence du catalogue ArduinoBlock Studio pour l'Arduino Uno.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Programmation & logique  
**Catégorie :** Conditions  
**Identifiant du bloc :** `switch_branch`

## Description

Branche du switch englobant une liste d'instructions.

## Apparence dans la palette de gauche

![Cas (case / default) — palette gauche](images/switch_branch-palette.png)

## Modes d'utilisation

### case (`case`)

Sélectionner le mode `case` dans le champ Mode.

![Bloc Cas (case / default) en mode case](images/switch_branch-case.png)

**Entrées :** mode (select), value (number).

**Sortie :** Conteneur case/default ; pas de retour.

### default (`default`)

Sélectionner le mode `default` dans le champ Mode.

![Bloc Cas (case / default) en mode default](images/switch_branch-default.png)

**Entrées :** mode (select), value (number).

**Sortie :** Conteneur case/default ; pas de retour.

Le bloc Cas/Défaut ne peut plus être posé directement sur la racine : son parent doit être un bloc Switch. Les deux modes case et default se déposent dans la zone interne du Switch et peuvent contenir les instructions habituelles.

## Contraintes et limites

Un case hors d'un switch est ignoré. Un seul default par switch.

## Validation

Tests de génération du C++ AVR, simulation pédagogique, compilation WASM et captures Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
