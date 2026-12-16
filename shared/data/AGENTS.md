---
id: "AGENT-SCOPE-SRC-DATA"
titre: "Instructions locales — Définitions et exemples de blocs"
type: "agent"
statut: "implémenté"
mise_a_jour: "2026-12-16"
---

# Instructions locales — Définitions et exemples de blocs

## Contexte

Règles additionnelles applicables à `shared/data/`.

## Objectifs

Garantir les invariants du domaine définitions et exemples de blocs sans dupliquer la configuration générale.

## Description

Lire le fichier racine `AGENTS.md` et les ADR correspondantes.

Modifier ensemble `blocks.ts`, `examples.ts`, `matrixPatterns.ts` et leurs consommateurs lorsqu’un bloc ou motif évolue. Les options UI, valeurs par défaut et bornes doivent refléter ce qui est effectivement généré/simulé. Créer des exemples indépendants sans mutation partagée.

## Contraintes et limites

Ces règles ne supplantent pas les interfaces publiques décrites par le code et les spécifications ; ne pas présumer de capacités non implémentées.

## Validation

Exécuter les tests concernés, `npm run typecheck`, `npm run agents:check` et le build lorsque les dépendances sont disponibles.

## Références

`shared/data/blocks.ts`, `shared/data/examples.ts`, `shared/data/matrixPatterns.ts`, `shared/types/blocks.ts` · `AGENTS.md` (racine)
