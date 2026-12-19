---
id: "BLOCK-SPI-BUS"
titre: "Bloc — Bus SPI"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Bus SPI

## Contexte

Fiche de référence du catalogue ArduinoBlock Studio pour l'Arduino Uno.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Communications  
**Catégorie :** Bus de communication  
**Identifiant du bloc :** `spi_bus`

## Description

Pilote le périphérique SPI matériel ATmega328P via ses registres.

## Apparence dans la palette de gauche

![Bus SPI — palette gauche](images/spi_bus-palette.png)

## Modes d'utilisation

### begin (`begin`)

Sélectionner le mode `begin` dans le champ Mode.

![Bloc Bus SPI en mode begin](images/spi_bus-begin.png)

**Entrées :** mode (select), value (number), clockMode (select).

**Sortie :** transfer retourne un byte.

### transfer (`transfer`)

Sélectionner le mode `transfer` dans le champ Mode.

![Bloc Bus SPI en mode transfer](images/spi_bus-transfer.png)

**Entrées :** mode (select), value (number), clockMode (select).

**Sortie :** transfer retourne un byte.

### configure (`configure`)

Sélectionner le mode `configure` dans le champ Mode.

![Bloc Bus SPI en mode configure](images/spi_bus-configure.png)

**Entrées :** mode (select), value (number), clockMode (select).

**Sortie :** transfer retourne un byte.

### end (`end`)

Sélectionner le mode `end` dans le champ Mode.

![Bloc Bus SPI en mode end](images/spi_bus-end.png)

**Entrées :** mode (select), value (number), clockMode (select).

**Sortie :** transfer retourne un byte.

## Contraintes et limites

Le bus SPI utilise D10 (SS), D11 (MOSI), D12 (MISO) et D13 (SCK). Gérer CS du périphérique séparément ; aucun périphérique SPI simulé.

## Validation

Tests de génération du C++ AVR, simulation pédagogique, compilation WASM et captures Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
