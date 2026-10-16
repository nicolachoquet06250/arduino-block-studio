---
id: "BLOCK-PARAM"
titre: "Bloc — Param"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Param

**Catégorie :** Structure  
**Identifiant du bloc :** `param`

## Description

Définit un paramètre typé dans la signature d'une fonction ou fait référence à un paramètre existant à l'intérieur de son corps.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Param — palette gauche](images/param-palette.png)

## Modes d'utilisation

### Définition (`definition`)

Déclare un paramètre dans la signature d'une fonction utilisateur.

![Bloc Param en mode Définition](images/param-definition.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Nom (`name`) | Texte | — | — |
| Type (`dataType`) | Sélection | — | Types Arduino pris en charge |

**Sortie :** Aucune sortie directe dans la définition.

### Utilisation (`use`)

Insère une référence à un paramètre déjà défini dans la fonction courante.

![Bloc Param en mode Utilisation](images/param-use.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Paramètre (`parameterId`) | Sélection | — | Paramètres déclarés de la fonction courante |

**Sortie :** Valeur du paramètre sélectionné, avec son type déclaré.

## Références

- [Catalogue des blocs](../../src/data/blocks.ts)
- [Vue palette](../../src/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../src/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../README.md)
- [Index des blocs](README.md)
