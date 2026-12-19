---
id: "BLOCK-OP-MODULO"
titre: "Bloc — Modulo (%)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Modulo (%)

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Données & opérations  
**Catégorie :** Mathématiques  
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

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue des blocs](../../../../shared/data/blocks.ts)
- [Vue palette](../../../../app/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../../../app/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../../../README.md)
- [Index des blocs](../../README.md)
