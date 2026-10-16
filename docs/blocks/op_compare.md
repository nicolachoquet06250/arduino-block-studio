---
id: "BLOCK-OP-COMPARE"
titre: "Bloc — Comparaison"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Comparaison

**Catégorie :** Opérations  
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

## Références

- [Catalogue de blocs](../../src/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../src/components/BlockPalette.vue)
- [Index de la documentation](README.md)
