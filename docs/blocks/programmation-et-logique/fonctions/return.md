---
id: "BLOCK-FUNCTION-RETURN"
titre: "Bloc — Return"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Return

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Programmation & logique  
**Catégorie :** Fonctions  
**Identifiant du bloc :** `function_return`

## Description

Retourne une valeur depuis la fonction utilisateur courante et interrompt son exécution.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Return — palette gauche](images/function_return-palette.png)

## Modes d'utilisation

### Utilisation standard

Retourne une valeur depuis la fonction utilisateur courante et interrompt son exécution.

![Bloc Return en mode Utilisation standard](images/function_return-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Valeur (`value`) | Nombre | — | — |

**Sortie :** La valeur renvoyée à l'appelant, du type de retour de la fonction.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue des blocs](../../../../shared/data/blocks.ts)
- [Vue palette](../../../../app/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../../../app/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../../../README.md)
- [Index des blocs](../../README.md)
