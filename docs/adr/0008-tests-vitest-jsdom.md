---
id: ADR-0008
titre: "ADR-0008 — Vitest, jsdom et Vue Test Utils"
type: adr
statut: adopté
mise_a_jour: 2026-10-14
---

# ADR-0008 — Vitest, jsdom et Vue Test Utils

## Contexte

La logique Pinia et les interactions SFC nécessitent des tests isolés.

## Objectifs

Consigner une décision architecturale déjà observable dans le code et ses compromis.

## Description

### Décision constatée

Configurer Vitest 3 avec jsdom, @vue/test-utils et provider de couverture V8, dans `vite.config.ts`.

### Conséquences

Les tests montent des composants et manipulent les stores ; contrôle statique des CSS Modules.

### Autres options

Aucune validation visuelle pixel à pixel n’est automatisée. Le rapport V8 est limité aux stores, services et composables.

## Contraintes et limites

Cette ADR documente la version actuelle : elle ne prouve pas qu’une discussion historique entre les alternatives a eu lieu.

## Validation

Exécuter `npm test`, `npm run typecheck`, `npm run test:coverage`.

## Références

[vite.config.ts](../../vite.config.ts) · [Tests](../../tests/)
