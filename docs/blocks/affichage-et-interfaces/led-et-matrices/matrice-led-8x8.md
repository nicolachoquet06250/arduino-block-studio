---
id: "BLOCK-MATRIX-DRAW"
titre: "Bloc — Matrice LED 8x8"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Matrice LED 8x8

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Affichage & interfaces  
**Catégorie :** LED & matrices  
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

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../../../app/components/BlockPalette.vue)
- [Index de la documentation](../../README.md)
