---
id: "AGENT-SCOPE-TESTS-TESTS"
titre: "Instructions locales — Tests et couverture"
type: "agent"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Instructions locales — Tests et couverture

## Contexte

Règles additionnelles applicables à `tests/`.

## Objectifs

Garantir les invariants du domaine tests et couverture sans dupliquer la configuration générale.

## Description

Lire le fichier racine `AGENTS.md` et les ADR correspondantes.

Répartir les tests dans `tests/unit/` (stores, services), `tests/components/` (Vue Test Utils, CSS Modules) et `tests/e2e/` (Playwright). Synchroniser les exigences dans `docs/exigences-tests/`. Exécuter `npm run test:unit`, `npm run test:components`, `npm run test:e2e` et `npm run test:requirements:check`. Employer Vitest, jsdom et Vue Test Utils ; attendre `nextTick()` après `mount()` et mutations asynchrones. Les tests d’interface ne sont pas tous des tests CSS statiques. Mesurer V8 sur TS et SFC, ne pas fixer de seuil arbitraire. Vérifier `npm run test:coverage` et les rapports si possible.

## Contraintes et limites

Ces règles ne supplantent pas les interfaces publiques décrites par le code et les spécifications ; ne pas présumer de capacités non implémentées.

## Validation

Exécuter les tests concernés, `npm run typecheck`, `npm run agents:check` et le build lorsque les dépendances sont disponibles.

## Références

`tests/`, `vite.config.ts`, `.github/workflows/coverage.yml` · `AGENTS.md` (racine)
