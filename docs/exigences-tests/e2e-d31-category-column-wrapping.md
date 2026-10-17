---
id: "E2E-D31"
titre: "Exigence de test — category icons stay beside wrapped labels inside widened left column"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-17"
---

# Exigence de test — category icons stay beside wrapped labels inside widened left column

## Contexte

Contrôle visuel automatisé de la navigation de catégories dans la palette ArduinoBlock Studio.

## Objectifs

Sur desktop, la navigation possède une colonne élargie, ses 20 libellés restent dans leurs boutons sur deux lignes au plus, les icônes sont à leur gauche et les cartes de blocs conservent leur accès.

## Description

### Exigence vérifiable

Le scénario `E2E-D31` doit réussir avec Playwright Chromium, en conservant le rendu visuel de chaque carte de bloc.

### Implémentation du test

- Fichier de test : [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- Nom / identification : `category icons stay beside wrapped labels inside widened left column`
- Classification : E2E Playwright
- Préconditions : application chargée dans le projet Chromium correspondant
- Résultat attendu : colonnes et libellés lisibles, icônes alignées horizontalement, aucun débordement.

### Traçabilité

Ce document est lié à un seul cas de test.

## Contraintes et limites

Les mesures du navigateur simulé ne remplacent pas des essais sur les appareils physiques.

## Validation

Exécuter `npm run test:e2e -- --grep "E2E-D31"`.

## Références

[`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts) · [SPEC-02](../specifications/02-palette-categories.md) · [SPEC-22](../specifications/22-sidebar-gauche-responsive.md)
