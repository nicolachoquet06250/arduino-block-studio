---
id: SPEC-13
titre: "SPEC-13 — Éditeur de matrice personnalisée"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# SPEC-13 — Éditeur de matrice personnalisée

## Contexte

Fonctionnalité disponible dans l’application ArduinoBlock Studio côté navigateur.

## Objectifs

Décrire le comportement implémenté, les règles, les échecs observables et les critères de vérification.

## Description

### Comportement

Le bloc `matrix_custom` comporte un nom « MonMotif » et une grille 8×8 de 64 boutons. Un clic inverse un pixel, « Réinitialiser » éteint toute la grille.

### Données et règles métier

`MatrixEditor` reçoit `modelValue`, normalise via `normalizeGrid`, émet `update:modelValue`; `WorkspaceBlock` répercute l’événement sur `workspace.updateField`. Le générateur utilise le nom assaini et un identifiant global unique par occurrence.

### Erreurs et cas limites

La modale « Ajouter une instruction » n’offre pas ce type (`childActionKeys` l’exclut), mais la palette l’offre. La grille ne peut contenir que des valeurs binaires 0 ou 1.

## Contraintes et limites

Aucune garantie supplémentaire n’est fournie au-delà du comportement du code source.

## Validation

Vérifier le basculement indépendant des pixels (`components.test.ts`) et l’unicité des noms (`arduinoCode.test.ts`).

## Références

[MatrixEditor.vue](../../app/components/MatrixEditor.vue) · [matrixPatterns.ts](../../shared/data/matrixPatterns.ts) · [WorkspaceBlock.vue](../../app/components/WorkspaceBlock.vue)
