---
id: "BLOCK-IF"
titre: "Bloc — Si (if)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Si (if)

**Catégorie :** Structure  
**Identifiant du bloc :** `if`

## Description

Exécute ses instructions enfants si la comparaison entre les deux entrées est vraie.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Si (if) — palette gauche](images/if-palette.png)

## Modes d'utilisation

### Utilisation standard

Exécute ses instructions enfants si la comparaison entre les deux entrées est vraie.

![Bloc Si (if) en mode Utilisation standard](images/if-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Entrée gauche (`left`) | Nombre | — | — |
| Opérateur (`operator`) | Sélection | — | ==, !=, >, >=, <, <= |
| Entrée droite (`right`) | Nombre | — | — |

**Sortie :** Aucune sortie.

## Références

- [Catalogue des blocs](../../src/data/blocks.ts)
- [Vue palette](../../src/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../src/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../README.md)
- [Index des blocs](README.md)
