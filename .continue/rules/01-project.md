---
id: "ADAPTER-CONTINUE"
titre: "Adaptateur Continue — ArduinoBlock Studio"
type: "agent"
statut: "implémenté"
mise_a_jour: "2026-10-14"
name: "ArduinoBlock Studio project instructions"
---

# Adaptateur Continue — ArduinoBlock Studio

## Contexte

Instructions persistantes reconnues par Continue pour ce dépôt.

## Objectifs

Appliquer sans dérive la source commune de vérité `AGENTS.md` et les règles locales pertinentes.

## Description

**Avant toute modification, lire et appliquer `AGENTS.md` (racine), puis les éventuels `AGENTS.md` proches des fichiers concernés.**

Règle locale Continue en chat/edit/agent : appliquer le référentiel `AGENTS.md` et les tests du domaine modifié. Ne pas confondre autocomplete et exécution d’agent.

Conserver les invariants suivants : Vue 3 Composition API + TypeScript strict + Pinia setup stores ; CSS Modules SFC ; arbre de blocs ordonné ; générateur C++ pur ; simulateur pédagogique seulement ; tests Vitest et documentation synchronisés.

Diriger les tâches spécialisées selon `docs/agents/ROUTING.md`.

## Contraintes et limites

Ne pas dupliquer les règles contradictoires, promettre des tests non exécutés ou introduire de dépendances non demandées.

## Validation

Terminer par `npm run agents:check`, `npm run typecheck`, `npm test`, `npm run test:coverage` et `npm run build` si les dépendances sont disponibles.

## Références

`AGENTS.md` · `docs/agents/ROUTING.md`
