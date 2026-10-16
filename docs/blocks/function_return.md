---
id: "BLOCK-FUNCTION-RETURN"
titre: "Bloc — Return"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Return

**Catégorie :** Structure  
**Identifiant du bloc :** `function_return`

## Description

Retourne une valeur depuis la fonction utilisateur courante et interrompt son exécution.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Return — palette gauche](images/function_return-palette.png)

## Modes d'utilisation

### Utilisation standard

Retourne une valeur depuis la fonction utilisateur courante et interrompt son exécution.

![Bloc Return en mode Utilisation standard](images/function_return-standard.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix possibles |
|---|---|---|---|
| Valeur (`value`) | Nombre | — | — |

**Sortie :** La valeur renvoyée à l'appelant, du type de retour de la fonction.

## Références

- [Catalogue des blocs](../../src/data/blocks.ts)
- [Vue palette](../../src/components/BlockPalette.vue) et [vue bloc dans l'espace de travail](../../src/components/WorkspaceBlock.vue)
- [Spécifications ArduinoBlock Studio](../README.md)
- [Index des blocs](README.md)
