---
id: "BLOCK-FUNCTION-CALL"
titre: "Bloc — Fonction"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Fonction

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Programmation & logique  
**Catégorie :** Fonctions  
**Identifiant du bloc :** `function_call`

## Description

Appelle une fonction utilisateur existante avec ses paramètres ; elle peut être placée comme instruction ou utilisée comme valeur lorsque son type de retour est compatible.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Fonction — palette gauche](images/function_call-palette.png)

## Modes d'utilisation

### Utilisation standard

Appelle une fonction utilisateur existante avec ses paramètres ; elle peut être placée comme instruction ou utilisée comme valeur lorsque son type de retour est compatible.

![Bloc Fonction en mode Utilisation standard](images/function_call-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Fonction (`functionId`) | Sélection | — | — |
| Arguments (dynamiques) (`arg_*`) | Nombre | — | Un champ par paramètre défini dans la fonction |

**Sortie :** Valeur du type de retour choisi lorsque l'appel est utilisé dans une expression ; aucune sortie directe lorsqu'il est utilisé comme instruction.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue des blocs](../../../../shared/data/blocks.ts)
- [Vue palette](../../../../app/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../../../app/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../../../README.md)
- [Index des blocs](../../README.md)
