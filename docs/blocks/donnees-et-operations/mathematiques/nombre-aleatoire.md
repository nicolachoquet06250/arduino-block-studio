---
id: "BLOCK-RANDOM-NUMBER"
titre: "Bloc — Nombre aléatoire"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Nombre aléatoire

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, basée sur les définitions de blocs et le rendu Vue.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Données & opérations  
**Catégorie :** Mathématiques  
**Identifiant du bloc :** `random_number`

## Description

Génère un entier pseudo-aléatoire : borne supérieure exclusive ; en mode intervalle, la borne inférieure est incluse.

## Apparence dans la palette de gauche

![Nombre aléatoire — palette gauche](images/random_number-palette.png)

## Modes d'utilisation

### max (`max`)

Mode `max` du bloc.

![Bloc Nombre aléatoire en mode max](images/random_number-max.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | max, range |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `min` (entier, uniquement range), `max` (entier, exclu). |

**Sortie :** Entier long (`long`).


### range (`range`)

Mode `range` du bloc.

![Bloc Nombre aléatoire en mode range](images/random_number-range.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | max, range |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `min` (entier, uniquement range), `max` (entier, exclu). |

**Sortie :** Entier long (`long`).


## Contraintes et limites

Utiliser `randomSeed()` en amont si une nouvelle séquence est souhaitée à chaque redémarrage.

## Validation

Vérifier les modes de bloc, la génération de sketch, la simulation pédagogique et les images via Vitest et Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
