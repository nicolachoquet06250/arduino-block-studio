---
id: SPEC-15
titre: "SPEC-15 — Démarrer, arrêter et redémarrer la simulation"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-15 — Démarrer, arrêter et redémarrer la simulation

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

Le bouton « Simuler » de la barre d’outils appelle `useSimulationClock.toggle()` ; l’état `simulator.running` change l’apparence du contrôle et le statut de la sidebar. « Arrêter » remet les périphériques virtuels à zéro.

### Données et règles métier

La phase Setup est exécutée une fois immédiatement à chaque `start`. La phase Loop est ordonnancée avec `setTimeout`; les mutations profondes de l’arbre pendant l’exécution déclenchent un redémarrage. `onScopeDispose` supprime le timer.

### Erreurs et cas limites

Pas de notion de pause/reprise ni de vitesse ajustable. Les délais sont approximatifs par les API de navigateur. Si aucune instruction boucle n’existe, une attente récurrente de 100 ms subsiste.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Contrôler l’état du bouton, les messages `[Démarrage de la simulation...]` et `[Simulation arrêtée]`, la remise à zéro et le nettoyage.

## Références

[AppHeader.vue](../../src/components/AppHeader.vue) · [useSimulationClock.ts](../../src/composables/useSimulationClock.ts) · [simulator.ts](../../src/stores/simulator.ts)
