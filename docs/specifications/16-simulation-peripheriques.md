---
id: SPEC-16
titre: "SPEC-16 — Carte et périphériques virtuels"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-16 — Carte et périphériques virtuels

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

La sidebar affiche une carte Arduino UNO dessinée en SVG, une LED intégrée 13, une LED externe 9, un potentiomètre A0, un servo 6, une matrice 8×8 et la console série. Le slider A0 est modifiable même à l’arrêt.

### Données et règles métier

`led13: boolean`, `led9: number`, `potValue: number` (0..1023 côté input, 512 initial), `servoAngle`, `servoMoved`, `matrixName`, `matrix[64]`, `serialLines` sont dans Pinia. LED 9 reflète sorties numériques/PWM, servo reflète `servo_write`, matrice reflète les deux types de bloc correspondants.

### Erreurs et cas limites

Ces composants virtuels sont des représentations simplifiées : pas de câblage configurable, de protocole MAX7219 simulé ni de port série physique.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

[simulator.test.ts](../../tests/unit/simulator.test.ts) vérifie les LED, la matrice et les messages ; contrôler le rendu SVG dans `ArduinoSimulator.vue`.

## Références

[ArduinoSimulator.vue](../../src/components/ArduinoSimulator.vue) · [simulator.ts](../../src/stores/simulator.ts)
