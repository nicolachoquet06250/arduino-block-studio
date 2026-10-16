---
id: "BLOCK-PIN-MODE"
titre: "Bloc — Configurer Broche"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Configurer Broche

**Catégorie :** Broches E/S  
**Identifiant du bloc :** `pin_mode`

## Description

Définit la direction et les résistances internes associées à une broche.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Configurer Broche — palette gauche](images/pin_mode-palette.png)

## Modes d'utilisation

### Sortie (`OUTPUT`)

Place la broche en sortie.

![Bloc Configurer Broche en mode Sortie](images/pin_mode-OUTPUT.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Broche (`pin`) | Sélection | — | 13, 9, 6, 3, 2 |
| Mode (`mode`) | Sélection | — | OUTPUT, INPUT, INPUT_PULLUP |

**Sortie :** Aucune sortie.

### Entrée (`INPUT`)

Place la broche en entrée haute impédance.

![Bloc Configurer Broche en mode Entrée](images/pin_mode-INPUT.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Broche (`pin`) | Sélection | — | 13, 9, 6, 3, 2 |
| Mode (`mode`) | Sélection | — | OUTPUT, INPUT, INPUT_PULLUP |

**Sortie :** Aucune sortie.

### Entrée avec pull-up (`INPUT_PULLUP`)

Place la broche en entrée avec résistance de rappel interne.

![Bloc Configurer Broche en mode Entrée avec pull-up](images/pin_mode-INPUT_PULLUP.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Broche (`pin`) | Sélection | — | 13, 9, 6, 3, 2 |
| Mode (`mode`) | Sélection | — | OUTPUT, INPUT, INPUT_PULLUP |

**Sortie :** Aucune sortie.

## Références

- [Catalogue de blocs](../../src/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../src/components/BlockPalette.vue)
- [Index de la documentation](README.md)
