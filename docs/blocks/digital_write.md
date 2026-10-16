---
id: "BLOCK-DIGITAL-WRITE"
titre: "Bloc — Ecrire Broche Numérique"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Ecrire Broche Numérique

**Catégorie :** Broches E/S  
**Identifiant du bloc :** `digital_write`

## Description

Positionne une broche numérique en logique haute ou basse.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Ecrire Broche Numérique — palette gauche](images/digital_write-palette.png)

## Modes d'utilisation

### HIGH (`HIGH`)

Écrit le niveau logique haut.

![Bloc Ecrire Broche Numérique en mode HIGH](images/digital_write-HIGH.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Broche (`pin`) | Sélection | — | 13, 9, 2 |
| État (`state`) | Sélection | — | HIGH, LOW |

**Sortie :** Aucune sortie.

### LOW (`LOW`)

Écrit le niveau logique bas.

![Bloc Ecrire Broche Numérique en mode LOW](images/digital_write-LOW.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Broche (`pin`) | Sélection | — | 13, 9, 2 |
| État (`state`) | Sélection | — | HIGH, LOW |

**Sortie :** Aucune sortie.

## Références

- [Catalogue de blocs](../../src/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../src/components/BlockPalette.vue)
- [Index de la documentation](README.md)
