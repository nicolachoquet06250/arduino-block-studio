---
id: "BLOCK-SERIAL-AVAILABLE"
titre: "Bloc — Données série disponibles"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Données série disponibles

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, basée sur les définitions de blocs et le rendu Vue.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Communications  
**Catégorie :** Communication série  
**Identifiant du bloc :** `serial_available`

## Description

Indique le nombre d'octets reçus sans les consommer, ou leur présence.

## Apparence dans la palette de gauche

![Données série disponibles — palette gauche](images/serial_available-palette.png)

## Modes d'utilisation

### count (`count`)

Mode `count` du bloc.

![Bloc Données série disponibles en mode count](images/serial_available-count.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | count, boolean |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | Aucune entrée hors mode. |

**Sortie :** `count` : `int` ; `boolean` : `bool`.


### boolean (`boolean`)

Mode `boolean` du bloc.

![Bloc Données série disponibles en mode boolean](images/serial_available-boolean.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | count, boolean |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | Aucune entrée hors mode. |

**Sortie :** `count` : `int` ; `boolean` : `bool`.


## Contraintes et limites

Initialiser `Serial.begin(baud)` pour la cible Arduino.

## Validation

Vérifier les modes de bloc, la génération de sketch, la simulation pédagogique et les images via Vitest et Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
