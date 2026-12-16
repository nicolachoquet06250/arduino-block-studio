---
id: "BLOCK-ARRAY-DATA"
titre: "Bloc — Tableau"
type: guide
statut: implémenté
mise_a_jour: 2026-10-17
---

# Tableau

## Contexte

Fiche de référence du catalogue de blocs ArduinoBlock Studio, basée sur les définitions de blocs et le rendu Vue.

## Objectifs

Présenter les modes, les entrées, les sorties et les captures authentiques du bloc.

**Famille :** Données & opérations  
**Catégorie :** Variables & mémoire  
**Identifiant du bloc :** `array_data`

## Description

Déclare un tableau global d'entiers, lit un élément ou écrit un élément.

## Apparence dans la palette de gauche

![Tableau — palette gauche](images/array_data-palette.png)

## Modes d'utilisation

### declare (`declare`)

Déclare le stockage global.

![Bloc Tableau en mode declare](images/array_data-declare.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | declare, get, set |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `name` (nom), `size` (1–64 éléments, declare), `index` (get/set), `value` (set). |

**Sortie :** `get` retourne `int` ; les deux autres modes n'ont aucune sortie.


### get (`get`)

Lit la valeur courante.

![Bloc Tableau en mode get](images/array_data-get.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | declare, get, set |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `name` (nom), `size` (1–64 éléments, declare), `index` (get/set), `value` (set). |

**Sortie :** `get` retourne `int` ; les deux autres modes n'ont aucune sortie.


### set (`set`)

Effectue une écriture.

![Bloc Tableau en mode set](images/array_data-set.png)

**Entrées :**

| Entrée / label | Type | Unité | Choix / plage |
|---|---|---|---|
| Mode (`mode`) | Sélection | — | declare, get, set |
| Valeurs selon le mode | Nombre / sélection / texte | Voir ci-dessous | `name` (nom), `size` (1–64 éléments, declare), `index` (get/set), `value` (set). |

**Sortie :** `get` retourne `int` ; les deux autres modes n'ont aucune sortie.


## Contraintes et limites

Une déclaration est requise ; les index sont bornés à la taille du tableau. Taille fixe à la génération.

## Validation

Vérifier les modes de bloc, la génération de sketch, la simulation pédagogique et les images via Vitest et Playwright.

## Références

- [Catalogue de blocs](../../../../shared/data/blocks.ts)
- [Générateur Arduino C++](../../../../app/services/arduinoCode.ts)
- [Index de la documentation](../../README.md)
