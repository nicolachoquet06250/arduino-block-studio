---
id: "BLOCK-BIT-MANIPULATION"
titre: "Bloc — Manipulation de bits"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Manipulation de bits

## Contexte

Fiche de référence du catalogue ArduinoBlock Studio pour l'Arduino Uno.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Données & opérations  
**Catégorie :** Bits & conversions  
**Identifiant du bloc :** `bit_manipulation`

## Description

Lit ou transforme une valeur entière au niveau binaire.

## Apparence dans la palette de gauche

![Manipulation de bits — palette gauche](images/bit_manipulation-palette.png)

## Modes d'utilisation

### read (`read`)

Sélectionner le mode `read` dans le champ Mode.

![Bloc Manipulation de bits en mode read](images/bit_manipulation-read.png)

**Entrées :** mode (select), value (number), index (number).

**Sortie :** read : bool ; autres : unsigned long.

### set (`set`)

Sélectionner le mode `set` dans le champ Mode.

![Bloc Manipulation de bits en mode set](images/bit_manipulation-set.png)

**Entrées :** mode (select), value (number), index (number).

**Sortie :** read : bool ; autres : unsigned long.

### clear (`clear`)

Sélectionner le mode `clear` dans le champ Mode.

![Bloc Manipulation de bits en mode clear](images/bit_manipulation-clear.png)

**Entrées :** mode (select), value (number), index (number).

**Sortie :** read : bool ; autres : unsigned long.

### toggle (`toggle`)

Sélectionner le mode `toggle` dans le champ Mode.

![Bloc Manipulation de bits en mode toggle](images/bit_manipulation-toggle.png)

**Entrées :** mode (select), value (number), index (number).

**Sortie :** read : bool ; autres : unsigned long.

### shl (`shl`)

Sélectionner le mode `shl` dans le champ Mode.

![Bloc Manipulation de bits en mode shl](images/bit_manipulation-shl.png)

**Entrées :** mode (select), value (number), index (number).

**Sortie :** read : bool ; autres : unsigned long.

### shr (`shr`)

Sélectionner le mode `shr` dans le champ Mode.

![Bloc Manipulation de bits en mode shr](images/bit_manipulation-shr.png)

**Entrées :** mode (select), value (number), index (number).

**Sortie :** read : bool ; autres : unsigned long.

## Contraintes et limites

N'affecte pas la variable source ; utiliser un bloc Affectation pour stocker le résultat. Les indices sont bornés à 0–31.

## Validation

Tests de génération du C++ AVR, simulation pédagogique, compilation WASM et captures Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
