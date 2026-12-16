---
id: "BLOCK-CONSTANT"
titre: "Bloc — Constante"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Constante

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Données & opérations  
**Catégorie :** Variables & mémoire  
**Identifiant du bloc :** `constant`

## Description

Déclare une valeur typée non modifiable, puis permet de la réutiliser dans des expressions.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Constante — palette gauche](images/constant-palette.png)

## Modes d'utilisation

### Initialisation (`init`)

Déclare une constante nommée et typée initialisée avec une valeur.

![Bloc Constante en mode Initialisation](images/constant-init.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | init, use |
| Nom (`name`) | Texte | — | — |
| Type (`dataType`) | Sélection | — | Types Arduino pris en charge |
| Valeur (`value`) | Nombre | — | — |

**Sortie :** Aucune sortie directe : crée une constante globale.

### Utilisation (`use`)

Lit la constante déclarée précédemment.

![Bloc Constante en mode Utilisation](images/constant-use.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | init, use |
| Nom (`name`) | Texte | — | — |

**Sortie :** Valeur de la constante, du type déclaré.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue des blocs](../../../../shared/data/blocks.ts)
- [Vue palette](../../../../app/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../../../app/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../../../README.md)
- [Index des blocs](../../README.md)
