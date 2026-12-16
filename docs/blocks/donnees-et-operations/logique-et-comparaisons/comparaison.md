---
id: "BLOCK-OP-COMPARE"
titre: "Bloc — Comparaison"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Comparaison

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Données & opérations  
**Catégorie :** Logique & comparaisons  
**Identifiant du bloc :** `op_compare`

## Description

Compare deux valeurs à l'aide de ==, !=, >, >=, < ou <=.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Comparaison — palette gauche](images/op_compare-palette.png)

## Modes d'utilisation

### Utilisation standard

Compare deux valeurs à l'aide de ==, !=, >, >=, < ou <=.

![Bloc Comparaison en mode Utilisation standard](images/op_compare-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Entrée gauche (`left`) | Nombre | — | — |
| Opérateur (`operator`) | Sélection | — | ==, !=, >, >=, <, <= |
| Entrée droite (`right`) | Nombre | — | — |

**Sortie :** Booléen : résultat de la comparaison.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../../../app/components/BlockPalette.vue)
- [Index de la documentation](../../README.md)
