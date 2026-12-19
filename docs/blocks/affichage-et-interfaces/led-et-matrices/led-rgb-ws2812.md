---
id: "BLOCK-NEOPIXEL-STRIP"
titre: "Bloc — LED RGB adressable WS2812"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# LED RGB WS2812

## Contexte

Fiche ArduinoBlock Studio pour l'Arduino Uno R3 et son simulateur pédagogique.

## Objectifs

Documenter les modes, les entrées, les sorties et fournir les captures réelles.

**Famille :** Affichage & interfaces  
**Catégorie :** LED & matrices  
**Identifiant du bloc :** `neopixel_strip`

## Description

Pilote jusqu'à 32 pixels GRB via le SPI matériel D11/MOSI.

## Apparence dans la palette de gauche

![LED RGB adressable WS2812 — palette gauche](images/neopixel_strip-palette.png)

## Modes d'utilisation

### begin (`begin`)

Mode begin du bloc.

![Bloc LED RGB adressable WS2812 en mode begin](images/neopixel_strip-begin.png)

**Entrées :** mode (select), count (number), index (number), red (number), green (number), blue (number), brightness (number).

**Sortie :** Instruction, pas de sortie directe.

### pixel (`pixel`)

Mode pixel du bloc.

![Bloc LED RGB adressable WS2812 en mode pixel](images/neopixel_strip-pixel.png)

**Entrées :** mode (select), count (number), index (number), red (number), green (number), blue (number), brightness (number).

**Sortie :** Instruction, pas de sortie directe.

### fill (`fill`)

Mode fill du bloc.

![Bloc LED RGB adressable WS2812 en mode fill](images/neopixel_strip-fill.png)

**Entrées :** mode (select), count (number), index (number), red (number), green (number), blue (number), brightness (number).

**Sortie :** Instruction, pas de sortie directe.

### brightness (`brightness`)

Mode brightness du bloc.

![Bloc LED RGB adressable WS2812 en mode brightness](images/neopixel_strip-brightness.png)

**Entrées :** mode (select), count (number), index (number), red (number), green (number), blue (number), brightness (number).

**Sortie :** Instruction, pas de sortie directe.

### show (`show`)

Mode show du bloc.

![Bloc LED RGB adressable WS2812 en mode show](images/neopixel_strip-show.png)

**Entrées :** mode (select), count (number), index (number), red (number), green (number), blue (number), brightness (number).

**Sortie :** Instruction, pas de sortie directe.

### clear (`clear`)

Mode clear du bloc.

![Bloc LED RGB adressable WS2812 en mode clear](images/neopixel_strip-clear.png)

**Entrées :** mode (select), count (number), index (number), red (number), green (number), blue (number), brightness (number).

**Sortie :** Instruction, pas de sortie directe.

### rainbow (`rainbow`)

Mode rainbow du bloc.

![Bloc LED RGB adressable WS2812 en mode rainbow](images/neopixel_strip-rainbow.png)

**Entrées :** mode (select), count (number), index (number), red (number), green (number), blue (number), brightness (number).

**Sortie :** Instruction, pas de sortie directe.

## Contraintes et limites

Transmission SPI encodée sur D11 à 2 MHz (1,5 µs par bit logique), timing à vérifier selon la variante de ruban. Partage SPI interdit pendant la transmission. Ajouter alimentation dédiée si nécessaire.

## Validation

Vérifier la génération du sketch AVR, la simulation, les tests de compilation WASM et les captures authentiques.

## Références

[Catalogue](../../../../shared/data/blocks.ts) · [Générateur](../../../../app/services/arduinoCode.ts) · [Sommaire](../../README.md)
