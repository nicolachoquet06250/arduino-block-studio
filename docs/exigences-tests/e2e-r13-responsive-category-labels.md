---
id: "E2E-R13"
titre: "Exigence de test — category text and icons fit the responsive drawer without horizontal overflow"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — category text and icons fit the responsive drawer without horizontal overflow

## Contexte

Contrôle visuel automatisé de la navigation de catégories dans la palette ArduinoBlock Studio.

## Objectifs

Sur tablette et mobile, le tiroir reste dans le viewport, la navigation précède les résultats qui occupent la largeur disponible, les icônes restent sur la même rangée que le texte, sans débordement.

## Description

### Exigence vérifiable

Le scénario `E2E-R13` doit réussir avec Playwright Chromium, en conservant le rendu visuel de chaque carte de bloc.

### Implémentation du test

- Fichier de test : [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- Nom / identification : `category text and icons fit the responsive drawer without horizontal overflow`
- Classification : E2E Playwright
- Préconditions : application chargée dans le projet Chromium correspondant
- Résultat attendu : colonnes et libellés lisibles, icônes alignées horizontalement, aucun débordement.

### Traçabilité

Ce document est lié à un seul cas de test.

## Contraintes et limites

Les mesures du navigateur simulé ne remplacent pas des essais sur les appareils physiques.

## Validation

Exécuter `npm run test:e2e -- --grep "E2E-R13"`.

## Références

[`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts) · [SPEC-02](../specifications/02-palette-categories.md) · [SPEC-22](../specifications/22-sidebar-gauche-responsive.md)
