---
id: "BLOCK-SERIAL_AVAILABLE"
titre: "Bloc Arduino — Octets série disponibles"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Octets série disponibles

## Contexte

Bloc `serial_available` proposé dans la catégorie **Moniteur** de la palette ArduinoBlock Studio.

**Catégorie :** Moniteur série  
**Identifiant du bloc :** `serial_available`

## Objectifs

Indique le nombre exact d'octets en attente dans le tampon de réception du port série Arduino.

## Description

### Apparence dans la palette de gauche

![Bloc Octets série disponibles dans la palette](images/serial_available-palette.png)

## Modes d'utilisation

### Compter les octets

Consulte la quantité d'octets non lus sans les retirer du tampon.

![Bloc Octets série disponibles en mode Compter les octets](images/serial_available-default.png)

**Entrées :**

Aucune entrée.

**Sortie :** int (nombre d'octets).

### Génération C++ Arduino

Le générateur utilise : `Serial.available()`.

## Contraintes et limites

Le résultat dépend des valeurs fournies et des caractéristiques de l'Arduino Uno.

## Validation

Cas automatisés `ADV-B01`, `ADV-B02` et `ADV-B03` dans [les tests des blocs avancés](../../tests/unit/advancedArduinoBlocks.test.ts), et captures de rendu générées par Playwright.

## Références

[Catalogue](../../src/data/blocks.ts) · [Générateur C++](../../src/services/arduinoCode.ts) · [Simulateur](../../src/stores/simulator.ts) · [Index des blocs](README.md)
