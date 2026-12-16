---
id: "BLOCK-DIGITAL-WRITE"
titre: "Bloc — Ecrire Broche Numérique"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Ecrire Broche Numérique

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, fondée sur les définitions et les composants réels de l’application.

## Objectifs

Décrire les modes, les entrées, les sorties et fournir des captures fidèles du bloc dans la palette et dans l’éditeur.

**Famille :** Matériel & contrôle  
**Catégorie :** Broches & E/S  
**Identifiant du bloc :** `digital_write`

## Description

Positionne une broche numérique en logique haute ou basse.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Ecrire Broche Numérique — palette gauche](images/digital_write-palette.png)

## Modes d'utilisation

### HIGH (`HIGH`)

Écrit le niveau logique haut.

![Bloc Ecrire Broche Numérique en mode HIGH](images/digital_write-HIGH.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Broche (`pin`) | Sélection | — | 13, 9, 2 |
| État (`state`) | Sélection | — | HIGH, LOW |

**Sortie :** Aucune sortie.

### LOW (`LOW`)

Écrit le niveau logique bas.

![Bloc Ecrire Broche Numérique en mode LOW](images/digital_write-LOW.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Broche (`pin`) | Sélection | — | 13, 9, 2 |
| État (`state`) | Sélection | — | HIGH, LOW |

**Sortie :** Aucune sortie.

## Contraintes et limites

Les captures représentent l’interface Vue à la date de mise à jour ; les règles de compilation et de simulation sont celles de la version du code source suivie par cette documentation.

## Validation

Contrôler les correspondances avec le catalogue, la présence des captures PNG et les vérifications de documentation du projet.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../../../app/components/BlockPalette.vue)
- [Index de la documentation](../../README.md)
