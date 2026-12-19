---
id: "BLOCK-LCD-I2C"
titre: "Bloc — Écran LCD I²C"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Écran LCD I²C

## Contexte

Fiche de référence du catalogue ArduinoBlock Studio pour l'Arduino Uno.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Affichage & interfaces  
**Catégorie :** LCD — Écriture & texte  
**Identifiant du bloc :** `lcd_i2c`

## Description

Commande un écran HD44780 à adaptateur PCF8574 sur I²C.

## Apparence dans la palette de gauche

![Écran LCD I²C — palette gauche](images/lcd_i2c-palette.png)

## Modes d'utilisation

### begin (`begin`)

Sélectionner le mode `begin` dans le champ Mode.

![Bloc Écran LCD I²C en mode begin](images/lcd_i2c-begin.png)

**Entrées :** mode (select), address (number), columns (select), message (text), column (number), row (number), state (select).

**Sortie :** Actions sur écran ; aucune valeur retournée.

### print (`print`)

Sélectionner le mode `print` dans le champ Mode.

![Bloc Écran LCD I²C en mode print](images/lcd_i2c-print.png)

**Entrées :** mode (select), address (number), columns (select), message (text), column (number), row (number), state (select).

**Sortie :** Actions sur écran ; aucune valeur retournée.

### cursor (`cursor`)

Sélectionner le mode `cursor` dans le champ Mode.

![Bloc Écran LCD I²C en mode cursor](images/lcd_i2c-cursor.png)

**Entrées :** mode (select), address (number), columns (select), message (text), column (number), row (number), state (select).

**Sortie :** Actions sur écran ; aucune valeur retournée.

### clear (`clear`)

Sélectionner le mode `clear` dans le champ Mode.

![Bloc Écran LCD I²C en mode clear](images/lcd_i2c-clear.png)

**Entrées :** mode (select), address (number), columns (select), message (text), column (number), row (number), state (select).

**Sortie :** Actions sur écran ; aucune valeur retournée.

### backlight (`backlight`)

Sélectionner le mode `backlight` dans le champ Mode.

![Bloc Écran LCD I²C en mode backlight](images/lcd_i2c-backlight.png)

**Entrées :** mode (select), address (number), columns (select), message (text), column (number), row (number), state (select).

**Sortie :** Actions sur écran ; aucune valeur retournée.

## Contraintes et limites

Adaptateur classique RS=P0, EN=P2, éclairage=P3, données=P4–P7 ; adresse par défaut 0x27 (39). Le caractère accentué n'est pas traduit en jeu de caractères HD44780.

## Validation

Tests de génération du C++ AVR, simulation pédagogique, compilation WASM et captures Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
