---
id: "BLOCK-OP-MULTIPLY"
titre: "Bloc — Multiplication (×)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Multiplication (×)

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Données & opérations  
**Catégorie :** Mathématiques  
**Identifiant du bloc :** `op_multiply`

## Description

Calcule le produit de deux entrées numériques.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Multiplication (×) — palette gauche](images/op_multiply-palette.png)

## Modes d'utilisation

### Utilisation standard

Calcule le produit de deux entrées numériques.

![Bloc Multiplication (×) en mode Utilisation standard](images/op_multiply-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Entrée gauche (`left`) | Nombre | — | — |
| Entrée droite (`right`) | Nombre | — | — |

**Sortie :** Nombre correspondant au produit.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue des blocs](../../../../shared/data/blocks.ts)
- [Vue palette](../../../../app/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../../../app/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../../../README.md)
- [Index des blocs](../../README.md)
