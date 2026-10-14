---
id: "AGENT-SCOPE-SRC-STORES"
titre: "Instructions locales — Stores Pinia et invariants d’état"
type: "agent"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Instructions locales — Stores Pinia et invariants d’état

## Contexte

Règles additionnelles applicables à `src/stores/`.

## Objectifs

Garantir les invariants du domaine stores pinia et invariants d’état sans dupliquer la configuration générale.

## Description

Lire le fichier racine `AGENTS.md` et les ADR correspondantes.

Employer exclusivement les setup stores réactifs. `workspace.ts` est la source de vérité de l’arbre ; garder `parentId`, validité du parent, interdiction des cycles et copies de champs. `ui.ts` pilote les panneaux/toasts ; `simulator.ts` porte les états périphériques. Ajouter des tests de mutation et de cas négatifs.

## Contraintes et limites

Ces règles ne supplantent pas les interfaces publiques décrites par le code et les spécifications ; ne pas présumer de capacités non implémentées.

## Validation

Exécuter les tests concernés, `npm run typecheck`, `npm run agents:check` et le build lorsque les dépendances sont disponibles.

## Références

`src/stores/workspace.ts`, `src/stores/ui.ts`, `src/stores/simulator.ts`, `tests/workspace.test.ts`, `tests/simulator.test.ts` · `AGENTS.md` (racine)
