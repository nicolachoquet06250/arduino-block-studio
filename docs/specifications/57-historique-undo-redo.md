---
id: SPEC-57
titre: "SPEC-57 — Historique des modifications et Undo / Redo"
type: specification
statut: en cours
mise_a_jour: 2026-10-18
---

# SPEC-57 — Historique des modifications et Undo / Redo

## Contexte

L'éditeur enregistre les blueprints localement mais ne propose pas d'annulation/rétablissement.

## Objectifs

Annuler et rétablir les modifications structurelles des blocs, sans interférer avec les champs de saisie ni mélanger les projets.

## Description

Un historique borné mémorise des snapshots du blueprint. Les mutations d'une même interaction sont groupées, et un nouvel événement après Undo efface la branche Redo. Les raccourcis sont Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z et Ctrl/Cmd+Y hors champs éditables. L'historique est isolé par projet et réinitialisé à l'ouverture d'un autre projet.

## Contraintes et limites

L'historique est en mémoire et disparaît au rechargement ; le programme courant continue d'être sauvegardé par le système de projets.

## Validation

Vitest : ajout, déplacement, édition, Undo/Redo, nouvelle branche, isolation au changement de projet. Tests Vue : boutons et raccourcis.

## Références

[Store](../../src/stores/workspace.ts) · [Projets](../../src/stores/projects.ts) · [Éditeur](../../src/components/WorkspaceCanvas.vue)
