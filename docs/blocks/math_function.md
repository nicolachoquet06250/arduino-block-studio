---
id: "BLOCK-MATH_FUNCTION"
titre: "Bloc Arduino — Fonctions mathématiques"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Fonctions mathématiques

## Contexte

Bloc `math_function` proposé dans la catégorie **Opérations** de la palette ArduinoBlock Studio.

**Catégorie :** Opérations  
**Identifiant du bloc :** `math_function`

## Objectifs

Applique une fonction mathématique à une ou deux entrées numériques. Les résultats sont évalués sous forme de nombres flottants.

## Description

### Apparence dans la palette de gauche

![Bloc Fonctions mathématiques dans la palette](images/math_function-palette.png)

## Modes d'utilisation

### Valeur absolue

Renvoie la valeur sans son signe.

![Bloc Fonctions mathématiques en mode Valeur absolue](images/math_function-abs.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `value` | Valeur | Aucune |

**Sortie :** float.

### Minimum

Renvoie la plus petite des deux valeurs.

![Bloc Fonctions mathématiques en mode Minimum](images/math_function-min.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `value` | Valeur | Aucune |
| `other` | Seconde valeur | Aucune |

**Sortie :** float.

### Maximum

Renvoie la plus grande des deux valeurs.

![Bloc Fonctions mathématiques en mode Maximum](images/math_function-max.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `value` | Valeur | Aucune |
| `other` | Seconde valeur | Aucune |

**Sortie :** float.

### Racine carrée

Calcule la racine carrée d'une valeur non négative.

![Bloc Fonctions mathématiques en mode Racine carrée](images/math_function-sqrt.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `value` | Valeur | Aucune |

**Sortie :** float.

### Puissance

Élève Valeur à la puissance Seconde valeur.

![Bloc Fonctions mathématiques en mode Puissance](images/math_function-pow.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `value` | Valeur | Aucune |
| `other` | Exposant | Aucune |

**Sortie :** float.

### Arrondi

Arrondit le nombre à l'entier le plus proche.

![Bloc Fonctions mathématiques en mode Arrondi](images/math_function-round.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `value` | Valeur | Aucune |

**Sortie :** float.

### Génération C++ Arduino

Le générateur utilise : `fabs / fmin / fmax / sqrt / pow / round`.

## Contraintes et limites

Le résultat dépend des valeurs fournies et des caractéristiques de l'Arduino Uno.

## Validation

Cas automatisés `ADV-B01`, `ADV-B02` et `ADV-B03` dans [les tests des blocs avancés](../../tests/unit/advancedArduinoBlocks.test.ts), et captures de rendu générées par Playwright.

## Références

[Catalogue](../../src/data/blocks.ts) · [Générateur C++](../../src/services/arduinoCode.ts) · [Simulateur](../../src/stores/simulator.ts) · [Index des blocs](README.md)
