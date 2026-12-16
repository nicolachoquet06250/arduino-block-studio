---
id: "BLOCK-PARAM"
titre: "Bloc — Param"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Param

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Programmation & logique  
**Catégorie :** Fonctions  
**Identifiant du bloc :** `param`

## Description

Définit un paramètre typé dans la signature d'une fonction ou fait référence à un paramètre existant à l'intérieur de son corps.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Param — palette gauche](images/param-palette.png)

## Modes d'utilisation

### Définition (`definition`)

Déclare un paramètre dans la signature d'une fonction utilisateur.

![Bloc Param en mode Définition](images/param-definition.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Nom (`name`) | Texte | — | — |
| Type (`dataType`) | Sélection | — | Types Arduino pris en charge |

**Sortie :** Aucune sortie directe dans la définition.

### Utilisation (`use`)

Insère une référence à un paramètre déjà défini dans la fonction courante.

![Bloc Param en mode Utilisation](images/param-use.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Paramètre (`parameterId`) | Sélection | — | Paramètres déclarés de la fonction courante |

**Sortie :** Valeur du paramètre sélectionné, avec son type déclaré.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue des blocs](../../../../shared/data/blocks.ts)
- [Vue palette](../../../../app/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../../../app/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../../../README.md)
- [Index des blocs](../../README.md)
