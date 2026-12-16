---
id: "BLOCK-MATH-FUNCTION"
titre: "Bloc — Fonctions mathématiques"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Fonctions mathématiques

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, basée sur les définitions de blocs et le rendu Vue.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Données & opérations  
**Catégorie :** Mathématiques  
**Identifiant du bloc :** `math_function`

## Description

Calcule une fonction mathématique sur une ou deux entrées numériques.

## Apparence dans la palette de gauche

![Fonctions mathématiques — palette gauche](images/math_function-palette.png)

## Modes d'utilisation

### abs (`abs`)

Mode `abs` du bloc.

![Bloc Fonctions mathématiques en mode abs](images/math_function-abs.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | abs, min, max, sqrt, pow, round |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `value` (valeur), `other` (deuxième opérande pour min, max ou pow). |

**Sortie :** Nombre décimal (`float`).


### min (`min`)

Mode `min` du bloc.

![Bloc Fonctions mathématiques en mode min](images/math_function-min.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | abs, min, max, sqrt, pow, round |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `value` (valeur), `other` (deuxième opérande pour min, max ou pow). |

**Sortie :** Nombre décimal (`float`).


### max (`max`)

Mode `max` du bloc.

![Bloc Fonctions mathématiques en mode max](images/math_function-max.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | abs, min, max, sqrt, pow, round |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `value` (valeur), `other` (deuxième opérande pour min, max ou pow). |

**Sortie :** Nombre décimal (`float`).


### sqrt (`sqrt`)

Mode `sqrt` du bloc.

![Bloc Fonctions mathématiques en mode sqrt](images/math_function-sqrt.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | abs, min, max, sqrt, pow, round |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `value` (valeur), `other` (deuxième opérande pour min, max ou pow). |

**Sortie :** Nombre décimal (`float`).


### pow (`pow`)

Mode `pow` du bloc.

![Bloc Fonctions mathématiques en mode pow](images/math_function-pow.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | abs, min, max, sqrt, pow, round |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `value` (valeur), `other` (deuxième opérande pour min, max ou pow). |

**Sortie :** Nombre décimal (`float`).


### round (`round`)

Mode `round` du bloc.

![Bloc Fonctions mathématiques en mode round](images/math_function-round.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | abs, min, max, sqrt, pow, round |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `value` (valeur), `other` (deuxième opérande pour min, max ou pow). |

**Sortie :** Nombre décimal (`float`).


## Contraintes et limites

Sur Uno, la précision de `double` est la même que celle de `float`; les domaines invalides (p. ex. sqrt négatif) retournent NaN.

## Validation

Vérifier les modes de bloc, la génération de sketch, la simulation pédagogique et les images via Vitest et Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
