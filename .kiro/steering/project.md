---
id: "ADAPTER-KIRO"
titre: "Adaptateur Kiro — ArduinoBlock Studio"
type: "agent"
statut: "implémenté"
mise_a_jour: "2026-10-14"
inclusion: "always"
---

# Adaptateur Kiro — ArduinoBlock Studio

## Contexte

Instructions persistantes reconnues par Kiro pour ce dépôt.

## Objectifs

Appliquer sans dérive la source commune de vérité `AGENTS.md` et les règles locales pertinentes.

## Description

**Avant toute modification, lire et appliquer `AGENTS.md` (racine), puis les éventuels `AGENTS.md` proches des fichiers concernés.**

Steering de projet : lire `AGENTS.md`, les ADR et les specs. Si un agent Kiro personnalisé est créé ultérieurement, lui déclarer explicitement cette ressource : les agents personnalisés ne chargent pas toujours les steerings automatiquement.

Conserver les invariants suivants : Vue 3 Composition API + TypeScript strict + Pinia setup stores ; CSS Modules SFC ; arbre de blocs ordonné ; générateur C++ pur ; simulateur pédagogique seulement ; tests Vitest et documentation synchronisés.

Diriger les tâches spécialisées selon `docs/agents/ROUTING.md`.

## Contraintes et limites

Ne pas dupliquer les règles contradictoires, promettre des tests non exécutés ou introduire de dépendances non demandées.

## Validation

Terminer par `npm run agents:check`, `npm run typecheck`, `npm test`, `npm run test:coverage` et `npm run build` si les dépendances sont disponibles.

## Références

`AGENTS.md` · `docs/agents/ROUTING.md`
