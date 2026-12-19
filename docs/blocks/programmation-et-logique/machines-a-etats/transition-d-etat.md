---
id: "BLOCK-STATE-TRANSITION"
titre: "Bloc — Transition d'état"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Transition d'état

## Contexte

Fiche ArduinoBlock Studio pour l'Arduino Uno R3 et son simulateur pédagogique.

## Objectifs

Documenter les modes, les entrées, les sorties et fournir les captures réelles.

**Famille :** Programmation & logique  
**Catégorie :** Machines à états  
**Identifiant du bloc :** `state_transition`

## Description

Déclenche un changement d'état ou expose l'état courant.

## Apparence dans la palette de gauche

![Transition d'état — palette gauche](images/state_transition-palette.png)

## Modes d'utilisation

### set (`set`)

Mode set du bloc.

![Bloc Transition d'état en mode set](images/state_transition-set.png)

**Entrées :** mode (select), state (number).

**Sortie :** current : expression long, set/reset : instructions.

### reset (`reset`)

Mode reset du bloc.

![Bloc Transition d'état en mode reset](images/state_transition-reset.png)

**Entrées :** mode (select), state (number).

**Sortie :** current : expression long, set/reset : instructions.

### current (`current`)

Mode current du bloc.

![Bloc Transition d'état en mode current](images/state_transition-current.png)

**Entrées :** mode (select), state (number).

**Sortie :** current : expression long, set/reset : instructions.

## Contraintes et limites

Changer pour l'état courant n'émet aucune transition. reset revient à l'état initial.

## Validation

Vérifier la génération du sketch AVR, la simulation, les tests de compilation WASM et les captures authentiques.

## Références

[Catalogue](../../../../shared/data/blocks.ts) · [Générateur](../../../../app/services/arduinoCode.ts) · [Sommaire](../../README.md)
