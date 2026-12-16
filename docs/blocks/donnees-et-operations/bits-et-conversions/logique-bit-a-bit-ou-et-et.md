---
id: "BLOCK-BITWISE-LOGIC"
titre: "Bloc — Logique bit à bit (| et &)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Logique bit à bit (| et &)

## Contexte

Fiche de référence du catalogue ArduinoBlock Studio pour l'Arduino Uno.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Données & opérations  
**Catégorie :** Bits & conversions  
**Identifiant du bloc :** `bitwise_logic`

## Description

Calcule le OU (|) ou le ET (&) binaire de deux entiers, bit par bit.

## Apparence dans la palette de gauche

![Logique bit à bit (| et &) — palette gauche](images/bitwise_logic-palette.png)

## Modes d'utilisation

### or (`or`)

Sélectionner le mode `or` dans le champ Mode.

![Bloc Logique bit à bit (| et &) en mode or](images/bitwise_logic-or.png)

**Entrées :** mode (select), left (number), right (number).

**Sortie :** Expression unsigned long.

### and (`and`)

Sélectionner le mode `and` dans le champ Mode.

![Bloc Logique bit à bit (| et &) en mode and](images/bitwise_logic-and.png)

**Entrées :** mode (select), left (number), right (number).

**Sortie :** Expression unsigned long.

## Contraintes et limites

Différent des opérations booléennes `&&` et `||` : chaque bit est traité indépendamment.

Le résultat est calculé en `unsigned long` sur 32 bits. Le bloc se dépose directement dans le champ **Valeur** d'une variable entière (`byte`, `char`, `short`, `unsigned short`, `int`, `unsigned int`, `long` ou `unsigned long`), y compris une variable `int` créée avec les réglages par défaut. Cela fonctionne avec les deux modes `or` et `and`, depuis la palette ou depuis un bloc déjà présent.

L'affectation à un type entier plus étroit peut tronquer les bits de poids fort selon les règles de conversion du C++. Pour conserver les 32 bits, choisir `unsigned long`. Une variable `bool`, `float` ou `double` n'accepte pas directement cette expression : utiliser le convertisseur de types approprié. Les références aux variables et les paramètres restent soumis au typage exact.

## Validation

Tests de génération du C++ AVR, simulation pédagogique, compilation WASM et captures Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
