---
id: "SKILL-EDIT-BLOCK-TREE"
titre: "Compétence — edit-block-tree"
type: "skill"
statut: "implémenté"
mise_a_jour: "2026-10-14"
name: "edit-block-tree"
description: "Ajouter/modifier un type de bloc, ses champs et ses règles d’imbrication."
---

# Compétence — edit-block-tree

## Contexte

Compétence réutilisable dédiée à ArduinoBlock Studio. Ajouter/modifier un type de bloc, ses champs et ses règles d’imbrication.

## Objectifs

Offrir une procédure de travail ciblée que les agents peuvent découvrir à la demande.

## Description

### Quand l’activer

Ajouter/modifier un type de bloc, ses champs et ses règles d’imbrication.

### Procédure

Lire `src/types/blocks.ts`, `src/data/blocks.ts`, `src/stores/workspace.ts`, `src/composables/useBlockDnD.ts`. Préserver conteneurs à la racine, parentId, absence de cycles et copie des tableaux. Mettre à jour UI, exemples, codegen et simulateur **si concernés**, écrire tests et spec correspondante.

### Rendu attendu

Changement minimal, tests appropriés et liens vers les décisions/spécifications affectées.

## Contraintes et limites

Le rôle d’agent dépend de l’outil installé ; un `SKILL.md` ne déclenche pas à lui seul un processus distant.

## Validation

Vérifier les commandes adaptées et `npm run agents:check` ; rapporter les vérifications impossibles.

## Références

`tests/workspace.test.ts` · `docs/specifications/03-creation-suppression.md` · `AGENTS.md`
