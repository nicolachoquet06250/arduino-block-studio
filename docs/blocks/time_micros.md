---
id: "BLOCK-TIME_MICROS"
titre: "Bloc Arduino — Chronomètre (micros)"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Chronomètre (micros)

## Contexte

Bloc `time_micros` proposé dans la catégorie **Contrôle** de la palette ArduinoBlock Studio.

**Catégorie :** Contrôle  
**Identifiant du bloc :** `time_micros`

## Objectifs

Mesure le temps depuis le démarrage de l'Arduino en microsecondes avec le compteur matériel micros().

## Description

### Apparence dans la palette de gauche

![Bloc Chronomètre (micros) dans la palette](images/time_micros-palette.png)

## Modes d'utilisation

### Temps actuel

Lit le compteur micros courant.

![Bloc Chronomètre (micros) en mode Temps actuel](images/time_micros-now.png)

**Entrées :**

Aucune entrée.

**Sortie :** unsigned long (µs).

### Temps écoulé

Soustrait une référence au compteur courant en tenant compte du débordement unsigned.

![Bloc Chronomètre (micros) en mode Temps écoulé](images/time_micros-elapsed.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `from` | Depuis | µs |

**Sortie :** unsigned long (µs).

### Génération C++ Arduino

Le générateur utilise : `micros()`.

## Contraintes et limites

Le résultat dépend des valeurs fournies et des caractéristiques de l'Arduino Uno.

## Validation

Cas automatisés `ADV-B01`, `ADV-B02` et `ADV-B03` dans [les tests des blocs avancés](../../tests/unit/advancedArduinoBlocks.test.ts), et captures de rendu générées par Playwright.

## Références

[Catalogue](../../src/data/blocks.ts) · [Générateur C++](../../src/services/arduinoCode.ts) · [Simulateur](../../src/stores/simulator.ts) · [Index des blocs](README.md)
