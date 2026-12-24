---
id: "ADR-0013"
titre: "ADR-0013 — Tests Playwright et exigences traçables"
type: "adr"
statut: "adopté"
mise_a_jour: "2026-12-23"
---

# ADR-0013 — Tests Playwright et exigences traçables

## Contexte

Le projet doit rester identique visuellement sur desktop tout en gérant les écrans tactiles, et les exigences de test doivent être auditables.

## Objectifs

Formaliser les décisions structurelles et leurs effets sur la CI.

## Description

### Décision constatée

Ajouter @playwright/test et des scénarios Chromium desktop, tablette et smartphone. Centraliser les assertions E2E dans tests/e2e/, consigner chaque scénario de test dans docs/exigences-tests/ selon le template standard, bloquer la publication gh-pages tant que les E2E ne passent pas.

### Répartition des suites

Vitest ne collecte que `tests/unit/` et `tests/components/` ; Playwright utilise exclusivement `tests/e2e/`. Les trois familles disposent de commandes npm indépendantes.

### Conséquences

La CI installe Chromium et réalise une validation navigateur en plus de Vitest ; temps d’exécution et usage de ressources plus élevés. Le réseau et l’environnement Playwright doivent être disponibles.

### Autres options

Refonte complète mobile et remplacement intégral du DnD HTML5 écartés pour préserver le comportement existant.

## Contraintes et limites

Sans prétention de tests Safari, Firefox ou appareils physiques ; Playwright exécute Chromium avec différents profils.

## Validation

Passage de `npm run agents:check`, `npm run typecheck`, `npm run test:coverage`, `npm run build` et `npm run test:e2e` dans le pipeline.

## Références

[Architecture](../technique/architecture.md) · [Spécifications](../specifications/24-drag-drop-tactile.md) · [Tests](../../tests/e2e/) · [Workflow](../../.github/workflows/coverage.yml)
