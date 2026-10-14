---
id: TECH-ORGANISATION_CODE
titre: "Organisation du code et contrats"
type: technique
statut: implémenté
mise_a_jour: 2026-10-14
---

# Organisation du code et contrats

## Contexte

La logique est distribuée entre données, types, stores, composables et composants.

## Objectifs

Localiser le point de modification approprié selon le besoin.

## Description

| Répertoire | Responsabilité | Exemple |
|---|---|---|
| `src/types` | Types de blocs, catégories, champs et DnD | `Block`, `DragPayload` |
| `src/data` | Catalogue immuable, exemples et motifs | `blockDefinitions`, `createExample`, `matrixPatterns` |
| `src/stores` | État et mutations métier | `workspace`, `simulator`, `ui` |
| `src/composables` | Coordination UI / chronologie / export / notifications | `useBlockDnD`, `useSimulationClock` |
| `src/services` | Transformation pure en sketch | `generateArduinoCode` |
| `src/components` | Rendu et événements Vue | `WorkspaceBlock.vue`, `ArduinoSimulator.vue` |
| `src/styles` | Reset/tokens et couleurs par famille | `global.css`, `blockColors.module.css` |
| `tests/unit` | Tests de logique métier et services | Vitest |
| `tests/components` | Tests Vue et CSS Modules | Vitest, Vue Test Utils |
| `tests/e2e` | Parcours desktop, tablette et mobile | Playwright |

### Flux d’ajout d’un bloc

`BlockPalette.vue` → `workspace.addBlock()` → mutation de `blocks` → re-rendu réactif `WorkspaceCanvas.vue` et recalcul de `CodePanel.vue`.

### Flux de simulation

`AppHeader.vue` → `useSimulationClock()` → `simulator.execute()` → `ArduinoSimulator.vue`.

### Flux de notifications

`useToast().showToast()` → `ui.notify()` → `ToastArea.vue` et nettoyage au bout de 3 secondes.

## Contraintes et limites

La création de blocs et la simulation sont des services du navigateur ; ces contrats ne représentent pas une API publique stable versionnée.

## Validation

Inspecter les composants listés et les tests associés. Les imports internes utilisent l’alias `@` configuré dans `vite.config.ts` et `tsconfig.json`.

## Références

[Code source](../../src/) · [Config Vite](../../vite.config.ts) · [Config TS](../../tsconfig.json)
