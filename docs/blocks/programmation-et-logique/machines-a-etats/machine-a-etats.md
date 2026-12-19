---
id: "BLOCK-STATE-MACHINE"
titre: "Bloc — Machine à états"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Machine à états

## Contexte

Fiche ArduinoBlock Studio pour l'Arduino Uno R3 et son simulateur pédagogique.

## Objectifs

Documenter les modes, les entrées, les sorties et fournir les captures réelles.

**Famille :** Programmation & logique  
**Catégorie :** Machines à états  
**Identifiant du bloc :** `state_machine`

## Description

Contient les états d'une machine déterministe globale et leur code.

## Apparence dans la palette de gauche

![Machine à états — palette gauche](images/state_machine-palette.png)

## Modes d'utilisation

### standard (`standard`)

Mode standard du bloc.

![Bloc Machine à états en mode standard](images/state_machine-standard.png)

**Entrées :** initial (number).

**Sortie :** Conteneur contenant uniquement des blocs État de machine.

## Contraintes et limites

Une seule machine partagée avec les transitions d'état. Événements d'entrée/sortie valables sur une itération.

## Validation

Vérifier la génération du sketch AVR, la simulation, les tests de compilation WASM et les captures authentiques.

## Références

[Catalogue](../../../../shared/data/blocks.ts) · [Générateur](../../../../app/services/arduinoCode.ts) · [Sommaire](../../README.md)
