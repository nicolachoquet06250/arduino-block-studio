---
id: SPEC-04
titre: "SPEC-04 — Glisser-déposer, ordre et imbrication"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-04 — Glisser-déposer, ordre et imbrication

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

Une carte de la palette est glissable ; une carte existante peut être déplacée avant/après une autre, ou à l’intérieur d’une zone enfants Setup/Loop. Le drop racine ajoute à la fin. Les cibles indiquent la zone survolée via l’état local `hover`.

### Données et règles métier

Drag payload JSON sur MIME `text/plain` : `{action:'add', key}` ou `{action:'move', id}`. Le composable accepte aussi une clé brute de définition. `moveBlock()` corrige l’indice lorsqu’un bloc est réordonné dans sa liste d’origine et met `parentId` à jour.

### Erreurs et cas limites

Cycle, auto-parenté, déplacement d’un conteneur sous un autre bloc ou parent non conteneur sont rejetés ; un toast d’erreur est affiché.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Tester changement de parent, ordre précis et rejet des cycles (`workspace.test.ts`). Faire un test manuel de drag sur navigateur.

## Références

[useBlockDnD.ts](../../src/composables/useBlockDnD.ts) · [WorkspaceBlock.vue](../../src/components/WorkspaceBlock.vue) · [WorkspaceCanvas.vue](../../src/components/WorkspaceCanvas.vue)
