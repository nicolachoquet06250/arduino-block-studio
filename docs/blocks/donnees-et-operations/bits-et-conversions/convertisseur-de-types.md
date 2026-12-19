---
id: "BLOCK-TYPE-CONVERTER"
titre: "Bloc — Convertisseur de types"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Convertisseur de types

## Contexte

Fiche ArduinoBlock Studio pour l'Arduino Uno R3 et son simulateur pédagogique.

## Objectifs

Documenter les modes, les entrées, les sorties et fournir les captures réelles.

**Famille :** Données & opérations  
**Catégorie :** Bits & conversions  
**Identifiant du bloc :** `type_converter`

## Description

Transforme une expression typée en valeur bool, int, long, byte, char, float ou double.

## Apparence dans la palette de gauche

![Convertisseur de types — palette gauche](images/type_converter-palette.png)

## Modes d'utilisation

### int (`int`)

Mode int du bloc.

![Bloc Convertisseur de types en mode int](images/type_converter-int.png)

**Entrées :** mode (select), value (number).

**Sortie :** Expression typée suivant le mode.

### long (`long`)

Mode long du bloc.

![Bloc Convertisseur de types en mode long](images/type_converter-long.png)

**Entrées :** mode (select), value (number).

**Sortie :** Expression typée suivant le mode.

### float (`float`)

Mode float du bloc.

![Bloc Convertisseur de types en mode float](images/type_converter-float.png)

**Entrées :** mode (select), value (number).

**Sortie :** Expression typée suivant le mode.

### double (`double`)

Mode double du bloc.

![Bloc Convertisseur de types en mode double](images/type_converter-double.png)

**Entrées :** mode (select), value (number).

**Sortie :** Expression typée suivant le mode.

### bool (`bool`)

Mode bool du bloc.

![Bloc Convertisseur de types en mode bool](images/type_converter-bool.png)

**Entrées :** mode (select), value (number).

**Sortie :** Expression typée suivant le mode.

### char (`char`)

Mode char du bloc.

![Bloc Convertisseur de types en mode char](images/type_converter-char.png)

**Entrées :** mode (select), value (number).

**Sortie :** Expression typée suivant le mode.

### byte (`byte`)

Mode byte du bloc.

![Bloc Convertisseur de types en mode byte](images/type_converter-byte.png)

**Entrées :** mode (select), value (number).

**Sortie :** Expression typée suivant le mode.

## Contraintes et limites

La conversion String nécessite un type String absent des contrats actuels ; cette version est numérique/booleénne.

## Validation

Vérifier la génération du sketch AVR, la simulation, les tests de compilation WASM et les captures authentiques.

## Références

[Catalogue](../../../../shared/data/blocks.ts) · [Générateur](../../../../app/services/arduinoCode.ts) · [Sommaire](../../README.md)
