---
id: "BLOCK-VARIABLE"
titre: "Bloc — Variable"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Variable

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Données & opérations  
**Catégorie :** Variables & mémoire  
**Identifiant du bloc :** `variable`

## Description

Déclare, lit ou modifie une variable typée utilisable dans les expressions et le programme Arduino.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Variable — palette gauche](images/variable-palette.png)

## Modes d'utilisation

### Initialisation (`init`)

Déclare la variable avec son nom, son type et sa valeur initiale.

![Bloc Variable en mode Initialisation](images/variable-init.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | init, use, assign |
| Nom (`name`) | Texte | — | — |
| Type (`dataType`) | Sélection | — | Types Arduino pris en charge |
| Valeur (`value`) | Nombre | — | — |

**Sortie :** Aucune sortie directe : crée une déclaration globale.

### Utilisation (`use`)

Référence une variable déjà déclarée dans une expression.

![Bloc Variable en mode Utilisation](images/variable-use.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | init, use, assign |
| Nom (`name`) | Texte | — | — |

**Sortie :** Valeur de la variable, du type déclaré.

### Assignation (`assign`)

Affecte une nouvelle valeur à une variable déjà déclarée.

![Bloc Variable en mode Assignation](images/variable-assign.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | init, use, assign |
| Nom (`name`) | Texte | — | — |
| Valeur (`value`) | Nombre | — | — |

**Sortie :** Aucune sortie directe : met à jour la variable.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue des blocs](../../../../shared/data/blocks.ts)
- [Vue palette](../../../../app/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../../../app/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../../../README.md)
- [Index des blocs](../../README.md)
