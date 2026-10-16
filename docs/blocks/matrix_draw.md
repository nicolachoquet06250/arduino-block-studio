---
id: "BLOCK-MATRIX-DRAW"
titre: "Bloc — Matrice LED 8x8"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Matrice LED 8x8

**Catégorie :** Matrice  
**Identifiant du bloc :** `matrix_draw`

## Description

Affiche un motif prédéfini sur une matrice de LED 8×8 et ajuste son intensité.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Matrice LED 8x8 — palette gauche](images/matrix_draw-palette.png)

## Modes d'utilisation

### Utilisation standard

Affiche un motif prédéfini sur une matrice de LED 8×8 et ajuste son intensité.

![Bloc Matrice LED 8x8 en mode Utilisation standard](images/matrix_draw-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Motif (`pattern`) | Sélection | — | Coeur, Sourire, Triste, Croix, Flèche, Plein, Vide |
| Luminosité (`brightness`) | Nombre | — | — |

**Sortie :** Aucune sortie.

## Références

- [Catalogue de blocs](../../src/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../src/components/BlockPalette.vue)
- [Index de la documentation](README.md)
