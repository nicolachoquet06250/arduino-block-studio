---
id: SPEC-12
titre: "SPEC-12 — Motifs prédéfinis de matrice LED 8×8"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-12 — Motifs prédéfinis de matrice LED 8×8

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

Le bloc `matrix_draw` permet de choisir « Coeur », « Sourire », « Triste », « Croix », « Flèche », « Plein », « Vide » et une intensité 1..15 (8 par défaut).

### Données et règles métier

Chaque motif est un tableau de 64 valeurs 0/1. Le générateur émet 8 octets `Bxxxxxxxx` dans une constante globale unique, initialise `LedControl(12, 11, 10, 1)` et applique intensité puis `lc.setRow` sur 8 lignes. Le simulateur reproduit le motif sous forme de LED roses.

### Erreurs et cas limites

La disposition DIN/CLK/CS est fixée et il n’y a qu’une matrice visualisée. La luminosité n’est pas reproduite comme intensité visuelle dans le simulateur.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Tester les constantes matrice produites (`arduinoCode.test.ts`) et l’affichage via `simulator.test.ts`.

## Références

[matrixPatterns.ts](../../shared/data/matrixPatterns.ts) · [arduinoCode.ts](../../app/services/arduinoCode.ts) · [ArduinoSimulator.vue](../../app/components/ArduinoSimulator.vue)
