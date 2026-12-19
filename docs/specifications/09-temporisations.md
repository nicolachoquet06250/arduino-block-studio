---
id: SPEC-09
titre: "SPEC-09 — Temporisations"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-09 — Temporisations

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

Le bloc `delay` ajoute une pause configurable en millisecondes, initialisée à 1000. Il peut être présent dans Setup ou Loop.

### Données et règles métier

La génération produit `delay(ms)` avec une valeur entière bornée à `0..60000`. Dans le simulateur, `useSimulationClock` programme le bloc suivant avec `setTimeout` de la même durée bornée.

### Erreurs et cas limites

Il ne s’agit pas d’une horloge temps réel ; une pause navigateur ou une surcharge peut décaler l’exécution. Les autres blocs sont séparés par 250 ms même sans delay.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Vérifier la présence des délais ordonnés dans le sketch Blink ; vérifier la temporisation dans le composable.

## Références

[blocks.ts](../../shared/data/blocks.ts) · [arduinoCode.ts](../../app/services/arduinoCode.ts) · [useSimulationClock.ts](../../app/composables/useSimulationClock.ts)
