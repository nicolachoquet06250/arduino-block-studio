---
id: "ADAPTER-WINDSURF-CASCADE"
titre: "Adaptateur Windsurf / Cascade — ArduinoBlock Studio"
type: "agent"
statut: "implémenté"
mise_a_jour: "2026-10-14"
trigger: "always_on"
---

# Adaptateur Windsurf / Cascade — ArduinoBlock Studio

## Contexte

Instructions persistantes reconnues par Windsurf / Cascade pour ce dépôt.

## Objectifs

Appliquer sans dérive la source commune de vérité `AGENTS.md` et les règles locales pertinentes.

## Description

**Avant toute modification, lire et appliquer `AGENTS.md` (racine), puis les éventuels `AGENTS.md` proches des fichiers concernés.**

Activer cette règle pour toutes les requêtes ; parcourir le référentiel `AGENTS.md` et le guide de routage. Les fonctionnalités Arduino ne sont pas simulées automatiquement au niveau du matériel.

Conserver les invariants suivants : Vue 3 Composition API + TypeScript strict + Pinia setup stores ; CSS Modules SFC ; arbre de blocs ordonné ; générateur C++ pur ; simulateur pédagogique seulement ; tests Vitest et documentation synchronisés.

Diriger les tâches spécialisées selon `docs/agents/ROUTING.md`.

## Contraintes et limites

Ne pas dupliquer les règles contradictoires, promettre des tests non exécutés ou introduire de dépendances non demandées.

## Validation

Terminer par `npm run agents:check`, `npm run typecheck`, `npm test`, `npm run test:coverage` et `npm run build` si les dépendances sont disponibles.

## Références

`AGENTS.md` · `docs/agents/ROUTING.md`
