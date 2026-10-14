---
id: "SPEC-24"
titre: "Déplacement tactile des blocs"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Déplacement tactile des blocs

## Contexte

Fonctionnalité responsive et/ou stratégie E2E ajoutée à ArduinoBlock Studio.

## Objectifs

Déplacement tactile des blocs.

## Description

Sur écrans tactiles, gérer les PointerEvent touch/pen en plus du DnD HTML5 souris : démarrer le geste à partir de la palette ou d’un bloc monté ; appui immobile obligatoire pendant **au moins 1 000 ms** avant le moindre glisser-déposer ; tout déplacement de plus de **9 px** avant expiration annule le drag sans empêcher le scroll natif ; déposer à la racine, dans Setup / Loop ou avant/après un bloc ; annuler hors zone valide ou à pointercancel ; ne pas dupliquer les blocs lors du relâchement.

## Contraintes et limites

Aucune modification des couleurs, des cartes ou de la disposition desktop. Une tablette iPad simulée par Chromium ne remplace pas un test physique sur Safari.

## Validation

Critères automatiques : E2E-T01, E2E-T02, E2E-T03, E2E-T04, E2E-T05, E2E-T06, E2E-T07, E2E-D12, E2E-D13.

## Références

- [`src/composables/useBlockDnD.ts`](../../src/composables/useBlockDnD.ts)
- [`src/components/BlockPalette.vue`](../../src/components/BlockPalette.vue)
- [`src/components/WorkspaceBlock.vue`](../../src/components/WorkspaceBlock.vue)
