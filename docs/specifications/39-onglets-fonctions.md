---
id: "SPEC-39"
titre: "SPEC-39 — Onglets et création de fonctions"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-39 — Onglets et création de fonctions

## Contexte

ArduinoBlock Studio ajoute des fonctions utilisateur à son éditeur visuel, sans sacrifier la structure du workspace ni les exemples Setup/Loop préexistants.

## Objectifs

Permettre onglets et création de fonctions de manière sûre et cohérente entre le store Pinia, les composants Vue, le générateur et le simulateur.

## Description

### Comportement

Le workspace affiche toujours un onglet Setup non supprimable. Le bouton Nouvelle fonction ajoute un conteneur de fonction distinct, construit et imbriqué comme le bloc Setup. Chaque onglet peut être sélectionné ; le reste du programme demeure conservé. La suppression d'un onglet utilisateur supprime sa définition et ses appels, jamais l'onglet Setup.

### Données et règles métier

Les fonctions ont un identifiant stable distinct de leur nom. Leur arbre d'instructions reste dans `workspace.blocks` sous un conteneur `function_def` et seul l'onglet actif s'affiche. Les exemples historiques Setup/Loop restent inchangés.

### Erreurs et cas limites

Les noms non valides, fonctions disparues, paramètres hors portée ou destinations de drop incompatibles sont refusés. Les appels récursifs dans le simulateur sont limités à une profondeur de 16 appels.

## Contraintes et limites

La compilation sur une carte Arduino réelle n'est pas réalisée. Le moteur de simulation reste pédagogique ; les délais dans des fonctions exécutées depuis Setup ne suspendent pas son initialisation immédiate.

## Validation

Tests Vitest (unités, composants), Playwright E2E, couverture V8 et build dans GitHub Actions. Les exigences individuelles sont tracées dans `docs/exigences-tests/`.

## Références

[Store](../../src/stores/workspace.ts) · [Onglets](../../src/components/WorkspaceCanvas.vue) · [Éditeur](../../src/components/BlockFields.vue) · [C++](../../src/services/arduinoCode.ts) · [Simulation](../../src/composables/useSimulationClock.ts)
