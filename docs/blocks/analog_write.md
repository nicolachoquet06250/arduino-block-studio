---
id: "BLOCK-ANALOG-WRITE"
titre: "Bloc — Ecrire PWM / Gradation"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Ecrire PWM / Gradation

**Catégorie :** Broches E/S  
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

## Références

- [Catalogue de blocs](../../src/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../src/components/BlockPalette.vue)
- [Index de la documentation](README.md)
