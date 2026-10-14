---
id: "ADAPTER-COPILOT-INSTRUCTIONS-STATE-AND-DOMAIN"
titre: "Adaptateur Copilot instructions — state-and-domain — ArduinoBlock Studio"
type: "agent"
statut: "implémenté"
mise_a_jour: "2026-10-14"
applyTo: "src/stores/**/*.ts,src/data/**/*.ts,src/types/**/*.ts"
---

# Adaptateur Copilot instructions — state-and-domain — ArduinoBlock Studio

## Contexte

Instructions persistantes reconnues par Copilot instructions — state-and-domain pour ce dépôt.

## Objectifs

Appliquer sans dérive la source commune de vérité `AGENTS.md` et les règles locales pertinentes.

## Description

**Avant toute modification, lire et appliquer `AGENTS.md` (racine), puis les éventuels `AGENTS.md` proches des fichiers concernés.**

Préserver le schéma arborescent, les identifiants, les valeurs de champs, les copies et l’interdiction des cycles.

Conserver les invariants suivants : Vue 3 Composition API + TypeScript strict + Pinia setup stores ; CSS Modules SFC ; arbre de blocs ordonné ; générateur C++ pur ; simulateur pédagogique seulement ; tests Vitest et documentation synchronisés.

Diriger les tâches spécialisées selon `docs/agents/ROUTING.md`.

## Contraintes et limites

Ne pas dupliquer les règles contradictoires, promettre des tests non exécutés ou introduire de dépendances non demandées.

## Validation

Terminer par `npm run agents:check`, `npm run typecheck`, `npm test`, `npm run test:coverage` et `npm run build` si les dépendances sont disponibles.

## Références

`AGENTS.md` · `docs/TEMPLATE.md` · `docs/agents/ROUTING.md`
