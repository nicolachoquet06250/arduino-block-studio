---
id: "BLOCK-ROTARY-ENCODER"
titre: "Bloc — Encodeur rotatif"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Encodeur rotatif

## Contexte

Fiche ArduinoBlock Studio pour l'Arduino Uno R3 et son simulateur pédagogique.

## Objectifs

Documenter les modes, les entrées, les sorties et fournir les captures réelles.

**Famille :** Matériel & contrôle  
**Catégorie :** Commandes & événements  
**Identifiant du bloc :** `rotary_encoder`

## Description

Interprète une entrée quadrature deux broches avec résistances pull-up.

## Apparence dans la palette de gauche

![Encodeur rotatif — palette gauche](images/rotary_encoder-palette.png)

## Modes d'utilisation

### position (`position`)

Mode position du bloc.

![Bloc Encodeur rotatif en mode position](images/rotary_encoder-position.png)

**Entrées :** mode (select), pinA (select), pinB (select).

**Sortie :** Expression long pour les trois modes lecture, reset est une instruction.

### direction (`direction`)

Mode direction du bloc.

![Bloc Encodeur rotatif en mode direction](images/rotary_encoder-direction.png)

**Entrées :** mode (select), pinA (select), pinB (select).

**Sortie :** Expression long pour les trois modes lecture, reset est une instruction.

### increment (`increment`)

Mode increment du bloc.

![Bloc Encodeur rotatif en mode increment](images/rotary_encoder-increment.png)

**Entrées :** mode (select), pinA (select), pinB (select).

**Sortie :** Expression long pour les trois modes lecture, reset est une instruction.

### reset (`reset`)

Mode reset du bloc.

![Bloc Encodeur rotatif en mode reset](images/rotary_encoder-reset.png)

**Entrées :** mode (select), pinA (select), pinB (select).

**Sortie :** Expression long pour les trois modes lecture, reset est une instruction.

## Contraintes et limites

Polling sans interruption. Résolution au quart de cycle. L'incrément est la variation de l'échantillon précédent.

## Validation

Vérifier la génération du sketch AVR, la simulation, les tests de compilation WASM et les captures authentiques.

## Références

[Catalogue](../../../../shared/data/blocks.ts) · [Générateur](../../../../app/services/arduinoCode.ts) · [Sommaire](../../README.md)
