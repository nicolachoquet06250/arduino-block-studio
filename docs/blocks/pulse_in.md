---
id: "BLOCK-PULSE_IN"
titre: "Bloc Arduino — Mesurer une impulsion"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Mesurer une impulsion

## Contexte

Bloc `pulse_in` proposé dans la catégorie **Broches E/S** de la palette ArduinoBlock Studio.

**Catégorie :** Broches E/S  
**Identifiant du bloc :** `pulse_in`

## Objectifs

Mesure une durée d'impulsion numérique à partir du front d'entrée attendu, avec une échéance maximale.

## Description

### Apparence dans la palette de gauche

![Bloc Mesurer une impulsion dans la palette](images/pulse_in-palette.png)

## Modes d'utilisation

### Mesure

Mesure un niveau HIGH ou LOW sur la broche indiquée jusqu'au timeout.

![Bloc Mesurer une impulsion en mode Mesure](images/pulse_in-default.png)

**Entrées :**

| Champ | Libellé | Unité |
|---|---|---|
| `pin` | Broche | Aucune |
| `level` | Niveau | Aucune |
| `timeout` | Timeout | µs |

**Sortie :** unsigned long (µs) ; zéro si timeout.

### Génération C++ Arduino

Le générateur utilise : `pulseIn(pin, HIGH/LOW, timeout)`.

## Contraintes et limites

Le simulateur n'échantillonne pas les fronts électriques réels : une mesure simulée retourne 0. Sur une carte physique, le timeout évite une attente illimitée.

## Validation

Cas automatisés `ADV-B01`, `ADV-B02` et `ADV-B03` dans [les tests des blocs avancés](../../tests/unit/advancedArduinoBlocks.test.ts), et captures de rendu générées par Playwright.

## Références

[Catalogue](../../src/data/blocks.ts) · [Générateur C++](../../src/services/arduinoCode.ts) · [Simulateur](../../src/stores/simulator.ts) · [Index des blocs](README.md)
