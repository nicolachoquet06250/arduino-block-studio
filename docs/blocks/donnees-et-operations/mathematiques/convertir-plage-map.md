---
id: "BLOCK-OP-MAP"
titre: "Bloc — Convertir plage (Map)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Convertir plage (Map)

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Données & opérations  
**Catégorie :** Mathématiques  
**Identifiant du bloc :** `op_map`

## Description

Convertit proportionnellement une valeur d'une plage d'entrée vers une plage de sortie.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Convertir plage (Map) — palette gauche](images/op_map-palette.png)

## Modes d'utilisation

### Entier long (`long`)

Effectue une conversion arithmétique entière.

![Bloc Convertir plage (Map) en mode Entier long](images/op_map-long.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | long, float, double |
| Valeur (`value`) | Nombre | — | — |
| Min. entrée (`inMin`) | Nombre | — | — |
| Max. entrée (`inMax`) | Nombre | — | — |
| Min. sortie (`outMin`) | Nombre | — | — |
| Max. sortie (`outMax`) | Nombre | — | — |

**Sortie :** Valeur numérique convertie au format long.

### Float (`float`)

Effectue la conversion en précision flottante float.

![Bloc Convertir plage (Map) en mode Float](images/op_map-float.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | long, float, double |
| Valeur (`value`) | Nombre | — | — |
| Min. entrée (`inMin`) | Nombre | — | — |
| Max. entrée (`inMax`) | Nombre | — | — |
| Min. sortie (`outMin`) | Nombre | — | — |
| Max. sortie (`outMax`) | Nombre | — | — |

**Sortie :** Valeur numérique convertie au format float.

### Double (`double`)

Effectue la conversion en précision flottante double.

![Bloc Convertir plage (Map) en mode Double](images/op_map-double.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | long, float, double |
| Valeur (`value`) | Nombre | — | — |
| Min. entrée (`inMin`) | Nombre | — | — |
| Max. entrée (`inMax`) | Nombre | — | — |
| Min. sortie (`outMin`) | Nombre | — | — |
| Max. sortie (`outMax`) | Nombre | — | — |

**Sortie :** Valeur numérique convertie au format double.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../../../app/components/BlockPalette.vue)
- [Index de la documentation](../../README.md)
