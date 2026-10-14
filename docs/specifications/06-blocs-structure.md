---
id: SPEC-06
titre: "SPEC-06 — Conteneurs Setup et Loop"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-06 — Conteneurs Setup et Loop

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

« Initialisation (Setup) » et « Boucle Infinie (Loop) » forment les deux seuls types de conteneurs ; ils affichent leurs enfants par rendu récursif et proposent une action d’ajout interne.

### Données et règles métier

Au sketch, les enfants des Setup racines sont émis dans `setup()`, ceux des Loop racines dans `loop()`. Les blocs racines hors conteneur sont ajoutés implicitement à `loop()`. Le simulateur exécute Setup une fois au démarrage, puis boucle sur les instructions Loop/racines.

### Erreurs et cas limites

Impossible d’imbriquer un conteneur dans un autre. Plusieurs conteneurs racines du même type sont agrégés à la génération.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Comparer ordre Blink et émission des fonctions Arduino (`arduinoCode.test.ts`).

## Références

[workspace.ts](../../src/stores/workspace.ts) · [arduinoCode.ts](../../src/services/arduinoCode.ts) · [useSimulationClock.ts](../../src/composables/useSimulationClock.ts)
