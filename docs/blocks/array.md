---
id: "BLOCK-ARRAY"
titre: "Bloc Arduino — Tableau"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Tableau

## Contexte

Bloc `array` proposé dans la catégorie **Structure** de la palette ArduinoBlock Studio.

**Catégorie :** Structure  
**Identifiant du bloc :** `array`

## Objectifs

Stocke plusieurs valeurs numériques d'un même type dans un tableau statique. La taille est limitée à 64 cases et les indices commencent à zéro.

## Description

### Apparence dans la palette de gauche

![Bloc Tableau dans la palette](images/array-palette.png)

## Modes d'utilisation

### Déclaration

Crée un tableau de taille fixe et initialise chaque case avec une valeur.

![Bloc Tableau en mode Déclaration](images/array-declare.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `name` | Nom | Aucune |
| `dataType` | Type | Aucune |
| `size` | Taille | Aucune |
| `value` | Valeur initiale | Aucune |

**Sortie :** Aucune.

### Lecture

Lit une case par son indice ; un indice hors limites renvoie zéro.

![Bloc Tableau en mode Lecture](images/array-read.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `name` | Nom | Aucune |
| `index` | Indice | Aucune |

**Sortie :** Valeur numérique du type du tableau.

### Modification

Modifie une case si son indice appartient au tableau.

![Bloc Tableau en mode Modification](images/array-write.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `name` | Nom | Aucune |
| `index` | Indice | Aucune |
| `value` | Valeur | Aucune |

**Sortie :** Aucune.

### Génération C++ Arduino

Le générateur utilise : `type name[size]; name[index]; name[index] = value;`.

## Contraintes et limites

Les tableaux sont statiques (1 à 64 cases) et l'accès hors limites renvoie zéro en lecture ou ignore l'écriture. Les déclarations partagent leur nom logique dans le programme.

## Validation

Cas automatisés `ADV-B01`, `ADV-B02` et `ADV-B03` dans [les tests des blocs avancés](../../tests/unit/advancedArduinoBlocks.test.ts), et captures de rendu générées par Playwright.

## Références

[Catalogue](../../src/data/blocks.ts) · [Générateur C++](../../src/services/arduinoCode.ts) · [Simulateur](../../src/stores/simulator.ts) · [Index des blocs](README.md)
