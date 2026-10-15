---
id: "SPEC-44"
titre: "SPEC-44 — Bloc Param utilisé en valeur"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-44 — Bloc Param utilisé en valeur

## Contexte

ArduinoBlock Studio ajoute des fonctions utilisateur à son éditeur visuel, sans sacrifier la structure du workspace ni les exemples Setup/Loop préexistants.

## Objectifs

Permettre bloc param utilisé en valeur de manière sûre et cohérente entre le store Pinia, les composants Vue, le générateur et le simulateur.

## Description

### Comportement

Le bloc Param déjà déclaré peut être glissé dans un champ de valeur, clé ou index compatible à l'intérieur de sa fonction, y compris dans un opérande d'expression arithmétique.

### Données et règles métier

Le dépôt crée une référence immuable `{kind:'parameter',functionId,parameterId}`. La portée du paramètre est locale à sa fonction et le bloc source n'est jamais déplacé. La génération et la simulation résolvent la valeur de l'argument actif.

### Erreurs et cas limites

Les noms non valides, fonctions disparues, paramètres hors portée ou destinations de drop incompatibles sont refusés. Les appels récursifs dans le simulateur sont limités à une profondeur de 16 appels.

## Contraintes et limites

La compilation sur une carte Arduino réelle n'est pas réalisée. Le moteur de simulation reste pédagogique ; les délais dans des fonctions exécutées depuis Setup ne suspendent pas son initialisation immédiate.

## Validation

Tests Vitest (unités, composants), Playwright E2E, couverture V8 et build dans GitHub Actions. Les exigences individuelles sont tracées dans `docs/exigences-tests/`.

## Références

[Store](../../src/stores/workspace.ts) · [Onglets](../../src/components/WorkspaceCanvas.vue) · [Éditeur](../../src/components/BlockFields.vue) · [C++](../../src/services/arduinoCode.ts) · [Simulation](../../src/composables/useSimulationClock.ts)
