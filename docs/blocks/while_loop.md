---
id: "BLOCK-WHILE-LOOP"
titre: "Bloc — Boucle Tant que"
type: guide
statut: implémenté
mise_a_jour: 2026-10-16
---

# Boucle Tant que

**Catégorie :** Structure  
**Identifiant du bloc :** `while_loop`

## Description

Répète une séquence d'instructions tant qu'une condition est vraie.

## Apparence dans la palette de gauche

Capture du bloc tel qu'il apparaît dans la palette gauche.

![Boucle Tant que — palette gauche](images/while_loop-palette.png)

## Modes d'utilisation

### While (`while`)

Teste la condition avant la première exécution.

![Bloc Boucle Tant que en mode While](images/while_loop-while.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | while, do_while |
| Condition (`condition`) | Nombre | — | — |

**Sortie :** Aucune sortie directe.

### Do While (`do_while`)

Exécute le corps au moins une fois avant le contrôle de la condition.

![Bloc Boucle Tant que en mode Do While](images/while_loop-do_while.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | while, do_while |
| Condition (`condition`) | Nombre | — | — |

**Sortie :** Aucune sortie directe.

## Références

- [Catalogue de blocs](../../src/data/blocks.ts)
- [Composants Vue palette et espace de travail](../../src/components/BlockPalette.vue)
- [Index de la documentation](README.md)
