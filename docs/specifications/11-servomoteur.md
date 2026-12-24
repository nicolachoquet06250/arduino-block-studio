---
id: SPEC-11
titre: "SPEC-11 — Position du servomoteur"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-11 — Position du servomoteur

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

Le bloc `servo_write` propose une broche 6 ou 9 et un angle 0..180 degrés (90 par défaut). Le simulateur affiche l’angle et la position du bras.

### Données et règles métier

Le générateur ajoute `#include <Servo.h>`, instancie une variable par broche distincte `Servo servoPinN`, l’attache dans `setup()` et émet `servoPinN.write(angle)`. Le simulateur borne l’angle et marque `servoMoved`.

### Erreurs et cas limites

Aucun modèle physique de vitesse, couple ou alimentation du servo. Les broches proposées sont spécifiques à l’éditeur.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Tester la déclaration, l’attachement et l’écriture (`arduinoCode.test.ts`) ; vérifier la valeur dans le simulateur.

## Références

[blocks.ts](../../shared/data/blocks.ts) · [arduinoCode.ts](../../app/services/arduinoCode.ts) · [simulator.ts](../../app/stores/simulator.ts)
