---
id: "BLOCK-SERVO-WRITE"
titre: "Bloc — Pivoter Servomoteur"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Pivoter Servomoteur

**Catégorie :** Broches E/S  
**Identifiant du bloc :** `servo_write`

## Description

Commande la position d'un servomoteur raccordé à une broche, selon un angle en degrés.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Pivoter Servomoteur — palette gauche](images/servo_write-palette.png)

## Modes d'utilisation

### Utilisation standard

Commande la position d'un servomoteur raccordé à une broche, selon un angle en degrés.

![Bloc Pivoter Servomoteur en mode Utilisation standard](images/servo_write-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Broche (`pin`) | Sélection | — | 6, 9 |
| Angle (`angle`) | Nombre | ° | — |

**Sortie :** Aucune sortie.

## Références

- [Catalogue de blocs](../../src/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../src/components/BlockPalette.vue)
- [Index de la documentation](README.md)
