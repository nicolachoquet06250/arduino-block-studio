---
id: "BLOCK-SETUP"
titre: "Bloc — Initialisation (Setup)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Initialisation (Setup)

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Programmation & logique  
**Catégorie :** Programme  
**Identifiant du bloc :** `setup`

## Description

Conteneur exécuté une fois au démarrage de la carte : il regroupe l'initialisation des broches, du port série et des périphériques.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Initialisation (Setup) — palette gauche](images/setup-palette.png)

## Modes d'utilisation

### Utilisation standard

Conteneur exécuté une fois au démarrage de la carte : il regroupe l'initialisation des broches, du port série et des périphériques.

![Bloc Initialisation (Setup) en mode Utilisation standard](images/setup-standard.png)

**Entrées :**

Aucune entrée configurable.

**Sortie :** Aucune sortie.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue des blocs](../../../../shared/data/blocks.ts)
- [Vue palette](../../../../app/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../../../app/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../../../README.md)
- [Index des blocs](../../README.md)
