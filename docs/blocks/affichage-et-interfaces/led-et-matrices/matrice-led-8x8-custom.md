---
id: "BLOCK-MATRIX-CUSTOM"
titre: "Bloc — Matrice LED 8x8 Custom"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Matrice LED 8x8 Custom

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Affichage & interfaces  
**Catégorie :** LED & matrices  
**Identifiant du bloc :** `matrix_custom`

## Description

Crée un motif personnalisé de 64 pixels et l'affiche sur la matrice LED 8×8.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Matrice LED 8x8 Custom — palette gauche](images/matrix_custom-palette.png)

## Modes d'utilisation

### Utilisation standard

Crée un motif personnalisé de 64 pixels et l'affiche sur la matrice LED 8×8.

![Bloc Matrice LED 8x8 Custom en mode Utilisation standard](images/matrix_custom-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Nom (`name`) | Texte | — | — |
| Grille 8×8 (`grid`) | Grille 8×8 | — | — |

**Sortie :** Aucune sortie.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../../../app/components/BlockPalette.vue)
- [Index de la documentation](../../README.md)
