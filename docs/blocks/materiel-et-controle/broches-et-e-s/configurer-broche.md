---
id: "BLOCK-PIN-MODE"
titre: "Bloc — Configurer Broche"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Configurer Broche

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Matériel & contrôle  
**Catégorie :** Broches & E/S  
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

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../../../app/components/BlockPalette.vue)
- [Index de la documentation](../../README.md)
