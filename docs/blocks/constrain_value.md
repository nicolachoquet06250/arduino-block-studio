---
id: "BLOCK-CONSTRAIN_VALUE"
titre: "Bloc Arduino — Limiter une valeur"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Limiter une valeur

## Contexte

Bloc `constrain_value` proposé dans la catégorie **Opérations** de la palette ArduinoBlock Studio.

**Catégorie :** Opérations  
**Identifiant du bloc :** `constrain_value`

## Objectifs

Ramène une valeur dans un intervalle numérique défini par deux bornes, pratique pour protéger un angle ou une consigne.

## Description

### Apparence dans la palette de gauche

![Bloc Limiter une valeur dans la palette](images/constrain_value-palette.png)

## Modes d'utilisation

### Limiter

Évalue la valeur et la borne entre Minimum et Maximum.

![Bloc Limiter une valeur en mode Limiter](images/constrain_value-default.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `value` | Valeur | Aucune |
| `min` | Minimum | Aucune |
| `max` | Maximum | Aucune |

**Sortie :** float.

### Génération C++ Arduino

Le générateur utilise : `constrain(value, min, max)`.

## Contraintes et limites

Le résultat dépend des valeurs fournies et des caractéristiques de l'Arduino Uno.

## Validation

Cas automatisés `ADV-B01`, `ADV-B02` et `ADV-B03` dans [les tests des blocs avancés](../../tests/unit/advancedArduinoBlocks.test.ts), et captures de rendu générées par Playwright.

## Références

[Catalogue](../../src/data/blocks.ts) · [Générateur C++](../../src/services/arduinoCode.ts) · [Simulateur](../../src/stores/simulator.ts) · [Index des blocs](README.md)
