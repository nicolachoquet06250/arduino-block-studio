---
id: "SPEC-41"
titre: "SPEC-41 — Bloc Fonction : appel et arguments"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-41 — Bloc Fonction : appel et arguments

## Contexte

ArduinoBlock Studio ajoute des fonctions utilisateur à son éditeur visuel, sans sacrifier la structure du workspace ni les exemples Setup/Loop préexistants.

## Objectifs

Permettre bloc fonction : appel et arguments de manière sûre et cohérente entre le store Pinia, les composants Vue, le générateur et le simulateur.

## Description

### Comportement

Le bloc Fonction affiche une liste déroulante de toutes les fonctions utilisateur déclarées. Lorsque la fonction sélectionnée change, le bloc expose autant de champs d'arguments que de paramètres de sa définition, dans le même ordre.

### Données et règles métier

Les arguments sont identifiés par `arg_<idDuParam>` et acceptent les expressions comme les autres champs de valeur. Un bloc Fonction peut aussi être **déposé comme expression** dans n'importe quel champ scalaire compatible (valeur, clé, index, Return, argument d'une autre fonction ou opérande). Le dépôt conserve le bloc source et crée une expression typée contenant l'ID de la fonction et ses arguments. Le menu de la fonction et ses arguments restent modifiables. Le générateur C++ utilise un prototype et un appel typé ; la simulation crée une portée d'arguments pour chaque appel.

### Erreurs et cas limites

Les noms non valides, fonctions disparues, paramètres hors portée ou destinations de drop incompatibles sont refusés. Les appels récursifs dans le simulateur sont limités à une profondeur de 16 appels.

### Validation stricte des types (SPEC-46)

Chaque argument `arg_<id>` est contrôlé selon le type C++ déclaré pour son paramètre. Lorsqu'un appel devient une valeur, la liste des fonctions ne propose que celles dont le type de retour correspond exactement au slot cible ; cela reste vrai dans les appels imbriqués.

## Contraintes et limites

La compilation sur une carte Arduino réelle n'est pas réalisée. Le moteur de simulation reste pédagogique ; les délais dans des fonctions exécutées depuis Setup ne suspendent pas son initialisation immédiate.

## Validation

Tests Vitest (unités, composants), Playwright E2E, couverture V8 et build dans GitHub Actions. Les exigences individuelles sont tracées dans `docs/exigences-tests/`.

## Références

[Store](../../src/stores/workspace.ts) · [Onglets](../../src/components/WorkspaceCanvas.vue) · [Éditeur](../../src/components/BlockFields.vue) · [C++](../../src/services/arduinoCode.ts) · [Simulation](../../src/composables/useSimulationClock.ts)
