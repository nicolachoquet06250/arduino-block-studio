---
id: "BLOCK-EEPROM-MEMORY"
titre: "Bloc — Mémoire EEPROM"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Mémoire EEPROM

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, basée sur les définitions de blocs et le rendu Vue.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Données & opérations  
**Catégorie :** Variables & mémoire  
**Identifiant du bloc :** `eeprom_memory`

## Description

Lit, écrit ou met à jour un octet de l'EEPROM interne Arduino Uno.

## Apparence dans la palette de gauche

![Mémoire EEPROM — palette gauche](images/eeprom_memory-palette.png)

## Modes d'utilisation

### read (`read`)

Lit la valeur courante.

![Bloc Mémoire EEPROM en mode read](images/eeprom_memory-read.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | read, write, update |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `address` (0–1023), `value` (0–255 pour write/update). |

**Sortie :** `read` : octet lu (`int`) ; écritures sans sortie.


### write (`write`)

Effectue une écriture.

![Bloc Mémoire EEPROM en mode write](images/eeprom_memory-write.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | read, write, update |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `address` (0–1023), `value` (0–255 pour write/update). |

**Sortie :** `read` : octet lu (`int`) ; écritures sans sortie.


### update (`update`)

Effectue une écriture.

![Bloc Mémoire EEPROM en mode update](images/eeprom_memory-update.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | read, write, update |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `address` (0–1023), `value` (0–255 pour write/update). |

**Sortie :** `read` : octet lu (`int`) ; écritures sans sortie.


## Contraintes et limites

Le compilateur AVR WASM embarqué ne fournit pas `EEPROM.h` et son éditeur de liens n'inclut pas les routines EEPROM AVR-LibC. Le générateur utilise donc un adaptateur d'accès direct aux registres EEPROM de l'ATmega328P (`EEAR`, `EEDR`, `EECR`), avec interruption masquée uniquement pendant la séquence critique d'écriture puis restauration de `SREG`. L'API générée reste `EEPROM.read/write/update`. Usure en écriture de l'EEPROM. `update` évite l'écriture si l'octet n'a pas changé. Le simulateur maintient ses données pendant les réinitialisations de simulation.

## Validation

Vérifier les modes de bloc, la génération de sketch, la simulation pédagogique et les images via Vitest et Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
