---
id: "BLOCK-OP-DIVIDE"
titre: "Bloc — Division (÷)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Division (÷)

**Catégorie :** Opérations  
**Identifiant du bloc :** `op_divide`

## Description

Calcule le quotient des deux entrées, avec protection contre une division par zéro dans le générateur.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Division (÷) — palette gauche](images/op_divide-palette.png)

## Modes d'utilisation

### Utilisation standard

Calcule le quotient des deux entrées, avec protection contre une division par zéro dans le générateur.

![Bloc Division (÷) en mode Utilisation standard](images/op_divide-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Entrée gauche (`left`) | Nombre | — | — |
| Entrée droite (`right`) | Nombre | — | — |

**Sortie :** Nombre correspondant au quotient (protection contre la division par zéro).

## Références

- [Catalogue des blocs](../../src/data/blocks.ts)
- [Vue palette](../../src/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../src/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../README.md)
- [Index des blocs](README.md)
