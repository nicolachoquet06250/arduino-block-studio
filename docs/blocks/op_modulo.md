---
id: "BLOCK-OP-MODULO"
titre: "Bloc — Modulo (%)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Modulo (%)

**Catégorie :** Opérations  
**Identifiant du bloc :** `op_modulo`

## Description

Calcule le reste d'une division entière, avec protection contre un diviseur nul.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Modulo (%) — palette gauche](images/op_modulo-palette.png)

## Modes d'utilisation

### Utilisation standard

Calcule le reste d'une division entière, avec protection contre un diviseur nul.

![Bloc Modulo (%) en mode Utilisation standard](images/op_modulo-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Entrée gauche (`left`) | Nombre | — | — |
| Entrée droite (`right`) | Nombre | — | — |

**Sortie :** Nombre entier correspondant au reste de division.

## Références

- [Catalogue des blocs](../../src/data/blocks.ts)
- [Vue palette](../../src/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../src/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../README.md)
- [Index des blocs](README.md)
