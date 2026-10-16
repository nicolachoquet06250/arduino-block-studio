---
id: "BLOCK-CONSTANT"
titre: "Bloc — Constante"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Constante

**Catégorie :** Structure  
**Identifiant du bloc :** `constant`

## Description

Déclare une valeur typée non modifiable, puis permet de la réutiliser dans des expressions.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Constante — palette gauche](images/constant-palette.png)

## Modes d'utilisation

### Initialisation (`init`)

Déclare une constante nommée et typée initialisée avec une valeur.

![Bloc Constante en mode Initialisation](images/constant-init.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | init, use |
| Nom (`name`) | Texte | — | — |
| Type (`dataType`) | Sélection | — | Types Arduino pris en charge |
| Valeur (`value`) | Nombre | — | — |

**Sortie :** Aucune sortie directe : crée une constante globale.

### Utilisation (`use`)

Lit la constante déclarée précédemment.

![Bloc Constante en mode Utilisation](images/constant-use.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | init, use |
| Nom (`name`) | Texte | — | — |

**Sortie :** Valeur de la constante, du type déclaré.

## Références

- [Catalogue des blocs](../../src/data/blocks.ts)
- [Vue palette](../../src/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../src/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../README.md)
- [Index des blocs](README.md)
