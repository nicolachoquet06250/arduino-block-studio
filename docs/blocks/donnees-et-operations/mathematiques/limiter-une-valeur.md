---
id: "BLOCK-CONSTRAIN-VALUE"
titre: "Bloc — Limiter une valeur"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Limiter une valeur

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, basée sur les définitions de blocs et le rendu Vue.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Données & opérations  
**Catégorie :** Mathématiques  
**Identifiant du bloc :** `constrain_value`

## Description

Sature un nombre entre les bornes min et max (entier long ou flottant).

## Apparence dans la palette de gauche

![Limiter une valeur — palette gauche](images/constrain_value-palette.png)

## Modes d'utilisation

### long (`long`)

Mode `long` du bloc.

![Bloc Limiter une valeur en mode long](images/constrain_value-long.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | long, float |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `value`, `min`, `max`. |

**Sortie :** Valeur bornée (`long` ou `float`).


### float (`float`)

Mode `float` du bloc.

![Bloc Limiter une valeur en mode float](images/constrain_value-float.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | long, float |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `value`, `min`, `max`. |

**Sortie :** Valeur bornée (`long` ou `float`).


## Contraintes et limites

Conserver min inférieur ou égal à max.

## Validation

Vérifier les modes de bloc, la génération de sketch, la simulation pédagogique et les images via Vitest et Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
