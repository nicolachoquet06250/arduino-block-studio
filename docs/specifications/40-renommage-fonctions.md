---
id: "SPEC-40"
titre: "SPEC-40 — Renommage d'une fonction"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-40 — Renommage d'une fonction

## Contexte

ArduinoBlock Studio ajoute des fonctions utilisateur à son éditeur visuel, sans sacrifier la structure du workspace ni les exemples Setup/Loop préexistants.

## Objectifs

Permettre renommage d'une fonction de manière sûre et cohérente entre le store Pinia, les composants Vue, le générateur et le simulateur.

## Description

### Comportement

Un double-clic sur l'onglet desktop ou un tap sur son onglet actif en écran tactile ouvre une saisie en place. Entrée ou sortie du champ valide le renommage ; Échap annule.

### Données et règles métier

Les noms sont nettoyés en identifiants C++ sûrs et rendus uniques. Les appels utilisent l'ID de définition, leur liaison survit au renommage.

### Erreurs et cas limites

Les noms non valides, fonctions disparues, paramètres hors portée ou destinations de drop incompatibles sont refusés. Les appels récursifs dans le simulateur sont limités à une profondeur de 16 appels.

## Contraintes et limites

La compilation sur une carte Arduino réelle n'est pas réalisée. Le moteur de simulation reste pédagogique ; les délais dans des fonctions exécutées depuis Setup ne suspendent pas son initialisation immédiate.

## Validation

Tests Vitest (unités, composants), Playwright E2E, couverture V8 et build dans GitHub Actions. Les exigences individuelles sont tracées dans `docs/exigences-tests/`.

## Références

[Store](../../src/stores/workspace.ts) · [Onglets](../../src/components/WorkspaceCanvas.vue) · [Éditeur](../../src/components/BlockFields.vue) · [C++](../../src/services/arduinoCode.ts) · [Simulation](../../src/composables/useSimulationClock.ts)
