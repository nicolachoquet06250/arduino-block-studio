---
id: "BLOCK-DIGITAL-READ"
titre: "Bloc — Lire entrée numérique"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Lire entrée numérique

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Matériel & contrôle  
**Catégorie :** Broches & E/S  
**Identifiant du bloc :** `digital_read`

## Description

Lit l'état logique d'une broche numérique ; le mode inverse retourne la valeur logique opposée.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Lire entrée numérique — palette gauche](images/digital_read-palette.png)

## Modes d'utilisation

### Normal (`normal`)

Renvoie vrai lorsque la broche est à l'état HIGH.

![Bloc Lire entrée numérique en mode Normal](images/digital_read-normal.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Broche (`pin`) | Sélection | — | 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13 |
| Mode (`mode`) | Sélection | — | normal, inverse |

**Sortie :** Booléen : vrai si HIGH.

### Inversé (`inverse`)

Renvoie vrai lorsque la broche est à l'état LOW.

![Bloc Lire entrée numérique en mode Inversé](images/digital_read-inverse.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Broche (`pin`) | Sélection | — | 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13 |
| Mode (`mode`) | Sélection | — | normal, inverse |

**Sortie :** Booléen : vrai si LOW.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue des blocs](../../../../shared/data/blocks.ts)
- [Vue palette](../../../../app/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../../../app/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../../../README.md)
- [Index des blocs](../../README.md)
