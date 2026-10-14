---
id: "AGENT-SCOPE-SRC-TYPES"
titre: "Instructions locales — Contrats TypeScript"
type: "agent"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Instructions locales — Contrats TypeScript

## Contexte

Règles additionnelles applicables à `src/types/`.

## Objectifs

Garantir les invariants du domaine contrats typescript sans dupliquer la configuration générale.

## Description

Lire le fichier racine `AGENTS.md` et les ADR correspondantes.

Préserver les unions `BlockKey`, `Category`, `BlockColor`, `ExampleKey` et les structures de bloc. Ne pas affaiblir `strict`, ne pas ajouter de `any` pour contourner la validation. Propager toute évolution du contrat aux définitions/stores/UI/tests.

## Contraintes et limites

Ces règles ne supplantent pas les interfaces publiques décrites par le code et les spécifications ; ne pas présumer de capacités non implémentées.

## Validation

Exécuter les tests concernés, `npm run typecheck`, `npm run agents:check` et le build lorsque les dépendances sont disponibles.

## Références

`src/types/blocks.ts`, `tsconfig.json`, `src/data/blocks.ts` · `AGENTS.md` (racine)
