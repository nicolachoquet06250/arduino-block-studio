---
id: "BLOCK-FOR-LOOP"
titre: "Bloc — Boucle Pour (for)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Boucle Pour (for)

**Catégorie :** Structure  
**Identifiant du bloc :** `for_loop`

## Description

Répète les instructions enfants en faisant évoluer un compteur de la valeur initiale jusqu'à une limite, selon le pas.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Boucle Pour (for) — palette gauche](images/for_loop-palette.png)

## Modes d'utilisation

### Croissant (`croissant`)

Le pas est positif et la limite haute est exclue.

![Bloc Boucle Pour (for) en mode Croissant](images/for_loop-croissant.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Début (`start`) | Nombre | — | — |
| Limite (exclue) (`end`) | Nombre | — | — |
| Pas (`step`) | Nombre | — | — |
| Mode (`mode`) | Sélection | — | croissant, decroissant, personnalise |

**Sortie :** Aucune sortie directe ; le compteur reste utilisable dans le corps de boucle.

### Décroissant (`decroissant`)

Le pas est négatif et la limite basse est exclue.

![Bloc Boucle Pour (for) en mode Décroissant](images/for_loop-decroissant.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Début (`start`) | Nombre | — | — |
| Limite (exclue) (`end`) | Nombre | — | — |
| Pas (`step`) | Nombre | — | — |
| Mode (`mode`) | Sélection | — | croissant, decroissant, personnalise |

**Sortie :** Aucune sortie directe ; le compteur reste utilisable dans le corps de boucle.

### Personnalisé (`personnalise`)

La direction dépend du signe du pas saisi.

![Bloc Boucle Pour (for) en mode Personnalisé](images/for_loop-personnalise.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Début (`start`) | Nombre | — | — |
| Limite (exclue) (`end`) | Nombre | — | — |
| Pas (`step`) | Nombre | — | — |
| Mode (`mode`) | Sélection | — | croissant, decroissant, personnalise |

**Sortie :** Aucune sortie directe ; le compteur reste utilisable dans le corps de boucle.

## Références

- [Catalogue de blocs](../../src/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../src/components/BlockPalette.vue)
- [Index de la documentation](README.md)
