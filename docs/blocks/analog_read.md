---
id: "BLOCK-ANALOG-READ"
titre: "Bloc — Lire entrée analogique"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Lire entrée analogique

**Catégorie :** Broches E/S  
**Identifiant du bloc :** `analog_read`

## Description

Lit la valeur analogique d'une entrée A0 à A5 de l'Arduino Uno, normalement comprise entre 0 et 1023.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Lire entrée analogique — palette gauche](images/analog_read-palette.png)

## Modes d'utilisation

### Utilisation standard

Lit la valeur analogique d'une entrée A0 à A5 de l'Arduino Uno, normalement comprise entre 0 et 1023.

![Bloc Lire entrée analogique en mode Utilisation standard](images/analog_read-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Broche (`pin`) | Sélection | — | A0, A1, A2, A3, A4, A5 |

**Sortie :** Entier : niveau analogique lu, généralement de 0 à 1023.

## Références

- [Catalogue des blocs](../../src/data/blocks.ts)
- [Vue palette](../../src/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../src/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../README.md)
- [Index des blocs](README.md)
