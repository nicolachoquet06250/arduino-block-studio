---
id: "BLOCK-DELAY"
titre: "Bloc — Attendre (Pause)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Attendre (Pause)

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Matériel & contrôle  
**Catégorie :** Temps & temporisation  
**Identifiant du bloc :** `delay`

## Description

Suspend l'exécution pendant le nombre de millisecondes choisi.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Attendre (Pause) — palette gauche](images/delay-palette.png)

## Modes d'utilisation

### Utilisation standard

Suspend l'exécution pendant le nombre de millisecondes choisi.

![Bloc Attendre (Pause) en mode Utilisation standard](images/delay-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Durée (`ms`) | Nombre | ms | — |

**Sortie :** Aucune sortie.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../../../app/components/BlockPalette.vue)
- [Index de la documentation](../../README.md)
