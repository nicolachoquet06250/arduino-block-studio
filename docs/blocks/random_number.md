---
id: "BLOCK-RANDOM_NUMBER"
titre: "Bloc Arduino — Nombre aléatoire"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Nombre aléatoire

## Contexte

Bloc `random_number` proposé dans la catégorie **Opérations** de la palette ArduinoBlock Studio.

**Catégorie :** Opérations  
**Identifiant du bloc :** `random_number`

## Objectifs

Produit un entier pseudo-aléatoire au moment de l'évaluation. La borne supérieure est toujours exclue.

## Description

### Apparence dans la palette de gauche

![Bloc Nombre aléatoire dans la palette](images/random_number-palette.png)

## Modes d'utilisation

### Maximum

Génère un entier compris entre 0 inclus et Maximum exclu.

![Bloc Nombre aléatoire en mode Maximum](images/random_number-maximum.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `max` | Maximum (exclu) | Aucune |

**Sortie :** long.

### Intervalle

Génère un entier entre Minimum inclus et Maximum exclu.

![Bloc Nombre aléatoire en mode Intervalle](images/random_number-interval.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `min` | Minimum | Aucune |
| `max` | Maximum (exclu) | Aucune |

**Sortie :** long.

### Génération C++ Arduino

Le générateur utilise : `random(max) / random(min, max)`.

## Contraintes et limites

Le résultat dépend des valeurs fournies et des caractéristiques de l'Arduino Uno.

## Validation

Cas automatisés `ADV-B01`, `ADV-B02` et `ADV-B03` dans [les tests des blocs avancés](../../tests/unit/advancedArduinoBlocks.test.ts), et captures de rendu générées par Playwright.

## Références

[Catalogue](../../src/data/blocks.ts) · [Générateur C++](../../src/services/arduinoCode.ts) · [Simulateur](../../src/stores/simulator.ts) · [Index des blocs](README.md)
