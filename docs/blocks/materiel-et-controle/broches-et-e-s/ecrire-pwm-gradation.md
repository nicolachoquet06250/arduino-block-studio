---
id: "BLOCK-ANALOG-WRITE"
titre: "Bloc — Ecrire PWM / Gradation"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Ecrire PWM / Gradation

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Matériel & contrôle  
**Catégorie :** Broches & E/S  
**Identifiant du bloc :** `analog_write`

## Description

Émet un signal PWM dont le rapport cyclique est codé entre 0 et 255.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Ecrire PWM / Gradation — palette gauche](images/analog_write-palette.png)

## Modes d'utilisation

### Utilisation standard

Émet un signal PWM dont le rapport cyclique est codé entre 0 et 255.

![Bloc Ecrire PWM / Gradation en mode Utilisation standard](images/analog_write-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Broche (`pin`) | Sélection | — | 9, 6, 5, 3 |
| Valeur PWM (`val`) | Nombre | — | — |

**Sortie :** Aucune sortie.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../../../app/components/BlockPalette.vue)
- [Index de la documentation](../../README.md)
