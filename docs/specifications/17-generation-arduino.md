---
id: SPEC-17
titre: "SPEC-17 — Génération du sketch Arduino C++"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-17 — Génération du sketch Arduino C++

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

L’onglet « Code C++ (.ino) » affiche un texte réactif recalculé via `computed(() => generateArduinoCode(workspace.blocks))`. Le document possède `#include <Arduino.h>`, `setup()` et `loop()` même si le workspace est vide.

### Données et règles métier

Includes Servo/LedControl conditionnels ; globals et initialisations périphériques générés si nécessaire ; expressions et valeurs bornées ; noms matrice uniques ; `{A0}` traduit en lecture analogique dynamique. Les blocs root hors Setup/Loop sont émis dans Loop.

### Erreurs et cas limites

L’application ne compile pas le C++ et ne vérifie ni la présence de LedControl dans l’IDE ni le support des broches physiques.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Tester sketch vide, ordre Blink, Servo, matrice, collisions de noms, chaînes et `{A0}` (`arduinoCode.test.ts`).

## Références

[arduinoCode.ts](../../src/services/arduinoCode.ts) · [CodePanel.vue](../../src/components/CodePanel.vue) · [tests](../../tests/unit/arduinoCode.test.ts)
