---
id: ADR-0001
titre: "ADR-0001 — Application Vite, Vue 3 et TypeScript"
type: adr
statut: adopté
mise_a_jour: 2026-10-14
---

# ADR-0001 — Application Vite, Vue 3 et TypeScript

## Contexte

L’ancienne interface monolithique a été remplacée par des composants fortement typés.

## Objectifs

Consigner une décision architecturale déjà observable dans le code et ses compromis.

## Description

### Décision constatée

Le projet utilise Vue 3 avec `<script setup lang="ts">`, Vite 6 et TypeScript `strict` avec `noUncheckedIndexedAccess` et `noUnusedLocals`. Entrée dans `src/main.ts`.

### Conséquences

Les écrans se décomposent en SFC, les types sont vérifiés lors de `npm run typecheck` et avant `npm run build`.

### Autres options

La réécriture en un HTML/script unique est hors du périmètre actuel ; les évaluations comparatives historiques ne sont pas présentes.

## Contraintes et limites

Cette ADR documente la version actuelle : elle ne prouve pas qu’une discussion historique entre les alternatives a eu lieu.

## Validation

Contrôler les options TS et les scripts npm ; lancer le build.

## Références

[package.json](../../package.json) · [tsconfig.json](../../tsconfig.json) · [main.ts](../../src/main.ts)
