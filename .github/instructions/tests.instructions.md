---
id: "ADAPTER-COPILOT-INSTRUCTIONS-TESTS"
titre: "Adaptateur Copilot instructions — tests — ArduinoBlock Studio"
type: "agent"
statut: "implémenté"
mise_a_jour: "2026-10-14"
applyTo: "tests/**/*.ts,vite.config.ts"
---

# Adaptateur Copilot instructions — tests — ArduinoBlock Studio

## Contexte

Instructions persistantes reconnues par Copilot instructions — tests pour ce dépôt.

## Objectifs

Appliquer sans dérive la source commune de vérité `AGENTS.md` et les règles locales pertinentes.

## Description

**Avant toute modification, lire et appliquer `AGENTS.md` (racine), puis les éventuels `AGENTS.md` proches des fichiers concernés.**

Classer les tests dans `tests/unit/`, `tests/components/` ou `tests/e2e/`, et maintenir leurs exigences documentaires. Respecter Vitest 3.2.4 et coverage-v8 alignés, jsdom, nextTick et les critères de non-régression.

Conserver les invariants suivants : Vue 3 Composition API + TypeScript strict + Pinia setup stores ; CSS Modules SFC ; arbre de blocs ordonné ; générateur C++ pur ; simulateur pédagogique seulement ; tests Vitest et documentation synchronisés.

Diriger les tâches spécialisées selon `docs/agents/ROUTING.md`.

## Contraintes et limites

Ne pas dupliquer les règles contradictoires, promettre des tests non exécutés ou introduire de dépendances non demandées.

## Validation

Terminer par `npm run agents:check`, `npm run typecheck`, `npm run test:unit`, `npm run test:components`, `npm run test:e2e`, `npm run test:requirements:check`, `npm test`, `npm run test:coverage` et `npm run build` si les dépendances sont disponibles.

## Références

`AGENTS.md` · `docs/TEMPLATE.md` · `docs/agents/ROUTING.md`
