---
id: "BLOCK-ELSE-IF"
titre: "Bloc — Sinon Si (else if)"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Sinon Si (else if)

**Catégorie :** Structure  
**Identifiant du bloc :** `else_if`

## Description

Ajoute une condition alternative après un bloc Si ou un autre Sinon Si, évaluée seulement si les branches précédentes n'ont pas été retenues.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Sinon Si (else if) — palette gauche](images/else_if-palette.png)

## Modes d'utilisation

### Utilisation standard

Ajoute une condition alternative après un bloc Si ou un autre Sinon Si, évaluée seulement si les branches précédentes n'ont pas été retenues.

![Bloc Sinon Si (else if) en mode Utilisation standard](images/else_if-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Entrée gauche (`left`) | Nombre | — | — |
| Opérateur (`operator`) | Sélection | — | ==, !=, >, >=, <, <= |
| Entrée droite (`right`) | Nombre | — | — |

**Sortie :** Aucune sortie.

## Références

- [Catalogue des blocs](../../src/data/blocks.ts)
- [Vue palette](../../src/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../src/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../README.md)
- [Index des blocs](README.md)
