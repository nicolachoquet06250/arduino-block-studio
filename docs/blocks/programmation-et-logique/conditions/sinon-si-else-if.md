---
id: "BLOCK-ELSE-IF"
titre: "Bloc — Sinon Si (else if)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Sinon Si (else if)

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Programmation & logique  
**Catégorie :** Conditions  
**Identifiant du bloc :** `else_if`

## Description

Ajoute une condition alternative après un bloc Si ou un autre Sinon Si, évaluée seulement si les branches précédentes n'ont pas été retenues.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Sinon Si (else if) — palette gauche](images/else_if-palette.png)

## Modes d'utilisation

### Utilisation standard

Ajoute une condition alternative après un bloc Si ou un autre Sinon Si, évaluée seulement si les branches précédentes n'ont pas été retenues.

![Bloc Sinon Si (else if) en mode Utilisation standard](images/else_if-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Entrée gauche (`left`) | Nombre | — | — |
| Opérateur (`operator`) | Sélection | — | ==, !=, >, >=, <, <= |
| Entrée droite (`right`) | Nombre | — | — |

**Sortie :** Aucune sortie.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue des blocs](../../../../shared/data/blocks.ts)
- [Vue palette](../../../../app/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../../../app/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../../../README.md)
- [Index des blocs](../../README.md)
