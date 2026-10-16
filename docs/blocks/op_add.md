---
id: "BLOCK-OP-ADD"
titre: "Bloc — Addition (+)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Addition (+)

**Catégorie :** Opérations  
**Identifiant du bloc :** `op_add`

## Description

Calcule la somme de deux valeurs numériques, utilisable comme valeur dans un autre bloc.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Addition (+) — palette gauche](images/op_add-palette.png)

## Modes d'utilisation

### Utilisation standard

Calcule la somme de deux valeurs numériques, utilisable comme valeur dans un autre bloc.

![Bloc Addition (+) en mode Utilisation standard](images/op_add-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Entrée gauche (`left`) | Nombre | — | — |
| Entrée droite (`right`) | Nombre | — | — |

**Sortie :** Nombre correspondant à la somme.

## Références

- [Catalogue des blocs](../../src/data/blocks.ts)
- [Vue palette](../../src/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../src/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../README.md)
- [Index des blocs](README.md)
