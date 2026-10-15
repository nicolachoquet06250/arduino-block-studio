---
id: "SPEC-42"
titre: "SPEC-42 — Bloc Return"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-42 — Bloc Return

## Contexte

ArduinoBlock Studio ajoute des fonctions utilisateur à son éditeur visuel, sans sacrifier la structure du workspace ni les exemples Setup/Loop préexistants.

## Objectifs

Permettre bloc return de manière sûre et cohérente entre le store Pinia, les composants Vue, le générateur et le simulateur.

## Description

### Comportement

Le bloc Return peut être inséré à l'intérieur d'une fonction, y compris sous une condition. Il termine l'exécution de la fonction en cours et possède un champ valeur acceptant les nombres, les opérations imbriquées et les blocs Variable, Constante ou Param déposés en mode Utilisation.

### Données et règles métier

Les fonctions sont traduites en `float` Arduino C++ et retournent 0 uniquement lorsqu’une sortie sans Return reste possible. Lorsque la dernière instruction directe est un Return explicite, le générateur supprime le `return 0;` implicite redondant. Le moteur de simulation remonte jusqu'à la portée de fonction et libère les paramètres.

### Erreurs et cas limites

Les noms non valides, fonctions disparues, paramètres hors portée ou destinations de drop incompatibles sont refusés. Les appels récursifs dans le simulateur sont limités à une profondeur de 16 appels.

### Validation stricte des types (SPEC-46)

La définition de la fonction expose désormais `returnType` parmi les onze types Arduino ; `float` reste le défaut compatible avec les fonctions historiques. La valeur d'un Return suit strictement ce type ; variables, constantes, paramètres et appels de fonction incompatibles sont rejetés. Le prototype et la définition C++ reproduisent le type sélectionné.

## Contraintes et limites

La compilation sur une carte Arduino réelle n'est pas réalisée. Le moteur de simulation reste pédagogique ; les délais dans des fonctions exécutées depuis Setup ne suspendent pas son initialisation immédiate.

## Validation

Tests Vitest (unités, composants), Playwright E2E, couverture V8 et build dans GitHub Actions. Les exigences individuelles sont tracées dans `docs/exigences-tests/`.

## Références

[Store](../../src/stores/workspace.ts) · [Onglets](../../src/components/WorkspaceCanvas.vue) · [Éditeur](../../src/components/BlockFields.vue) · [C++](../../src/services/arduinoCode.ts) · [Simulation](../../src/composables/useSimulationClock.ts)
