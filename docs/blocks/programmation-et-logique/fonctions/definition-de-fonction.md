---
id: "BLOCK-FUNCTION-DEF"
titre: "Bloc — Définition de fonction"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Définition de fonction

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Programmation & logique  
**Catégorie :** Fonctions  
**Identifiant du bloc :** `function_def`

## Description

Déclare une fonction utilisateur nommée, ses paramètres typés et son type de retour. Son contenu est édité dans un onglet dédié.

## Apparence dans la palette de gauche

Ce bloc ne figure pas dans la palette gauche. Il est créé par le bouton **+ Nouvelle fonction** situé dans les onglets au-dessus de l'espace de travail.

![Définition de fonction — bouton Nouvelle fonction](images/function_def-palette.png)

## Modes d'utilisation

### Utilisation standard

Déclare une fonction utilisateur nommée, ses paramètres typés et son type de retour. Son contenu est édité dans un onglet dédié.

![Bloc Définition de fonction en mode Utilisation standard](images/function_def-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Nom (`name`) | Texte | — | — |
| Type de retour (`returnType`) | Sélection | — | Types Arduino pris en charge |

**Sortie :** Aucune sortie directe du bloc définition ; les appels produisent éventuellement une valeur du type de retour.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue des blocs](../../../../shared/data/blocks.ts)
- [Vue palette](../../../../app/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../../../app/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../../../README.md)
- [Index des blocs](../../README.md)
