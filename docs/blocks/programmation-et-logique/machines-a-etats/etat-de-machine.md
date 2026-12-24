---
id: "BLOCK-STATE-BRANCH"
titre: "Bloc — État de machine"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# État de machine

## Contexte

Fiche ArduinoBlock Studio pour l'Arduino Uno R3 et son simulateur pédagogique.

## Objectifs

Documenter les modes, les entrées, les sorties et fournir les captures réelles.

**Famille :** Programmation & logique  
**Catégorie :** Machines à états  
**Identifiant du bloc :** `state_branch`

## Description

Décrit ce qui doit être exécuté pour un état actif, à son entrée ou à sa sortie.

## Apparence dans la palette de gauche

![État de machine — palette gauche](images/state_branch-palette.png)

## Modes d'utilisation

### active (`active`)

Mode active du bloc.

![Bloc État de machine en mode active](images/state_branch-active.png)

**Entrées :** mode (select), state (number).

**Sortie :** Conteneur à placer exclusivement dans une machine à états.

### enter (`enter`)

Mode enter du bloc.

![Bloc État de machine en mode enter](images/state_branch-enter.png)

**Entrées :** mode (select), state (number).

**Sortie :** Conteneur à placer exclusivement dans une machine à états.

### exit (`exit`)

Mode exit du bloc.

![Bloc État de machine en mode exit](images/state_branch-exit.png)

**Entrées :** mode (select), state (number).

**Sortie :** Conteneur à placer exclusivement dans une machine à états.

Le numéro d'état reste configurable dans les trois modes : actif, entrée et sortie. La sélection s'effectue par comparaison avec cet entier.

## Contraintes et limites

Les états sont identifiés par un entier, la transition peut être déclenchée depuis une branche.

## Validation

Vérifier la génération du sketch AVR, la simulation, les tests de compilation WASM et les captures authentiques.

## Références

[Catalogue](../../../../shared/data/blocks.ts) · [Générateur](../../../../app/services/arduinoCode.ts) · [Sommaire](../../README.md)
