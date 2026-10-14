---
id: "SPEC-26"
titre: "Vérification E2E multi-écrans avec Playwright"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Vérification E2E multi-écrans avec Playwright

## Contexte

Fonctionnalité responsive et/ou stratégie E2E ajoutée à ArduinoBlock Studio.

## Objectifs

Vérification E2E multi-écrans avec Playwright.

## Description

Déployer des parcours E2E réels dans Chromium pour desktop, tablette et smartphone : structure et interactions de l’éditeur, modales, catégories, boutons, sketch, simulateur, export, panneaux repliables, gestes tactiles natifs et drag-and-drop souris. Exécuter ces vérifications avant la publication de dist vers gh-pages.

## Contraintes et limites

Aucune modification des couleurs, des cartes ou de la disposition desktop. Une tablette iPad simulée par Chromium ne remplace pas un test physique sur Safari.

## Validation

Critères automatiques : E2E-D01 à E2E-D15, E2E-R01 à E2E-R11, E2E-T01 à E2E-T05.

## Références

- [`playwright.config.ts`](../../playwright.config.ts)
- [`tests/e2e/`](../../tests/e2e/)
- [`.github/workflows/coverage.yml`](../../.github/workflows/coverage.yml)
