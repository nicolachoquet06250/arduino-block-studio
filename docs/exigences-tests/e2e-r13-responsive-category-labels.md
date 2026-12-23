---
id: "E2E-R13"
titre: "Exigence de test — category text and icons fit the responsive drawer without horizontal overflow"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — category text and icons fit the responsive drawer without horizontal overflow

## Contexte

Contrôle visuel automatisé de la navigation de catégories dans la palette ArduinoBlock Studio.

## Objectifs

Sur tablette et mobile, la navigation s’affiche au-dessus des résultats. Les icônes restent sur la même rangée que le texte, sans débordement horizontal.

## Description

### Exigence vérifiable

La largeur du tiroir est de 358 px si l’écran mesure au moins 390 px. En dessous, elle laisse 32 px de marge à droite. La navigation doit rester au-dessus des résultats. Le test ouvre une famille, contrôle l’alignement des icônes et retrouve le bloc `delay`.

### Implémentation du test

- Fichier de test : [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- Nom / identification : `category text and icons fit the responsive drawer without horizontal overflow`
- Classification : E2E Playwright
- Préconditions : application chargée dans le projet Chromium correspondant
- Le test vérifie que les libellés restent lisibles et que la page garde la largeur de l’écran.

### Traçabilité

Ce document est lié à un seul cas de test.

## Contraintes et limites

Les mesures du navigateur simulé ne remplacent pas des essais sur les appareils physiques.

## Validation

Exécuter `npm run test:e2e -- --grep "E2E-R13"`.

## Références

[`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts) · [SPEC-02](../specifications/02-palette-categories.md) · [SPEC-22](../specifications/22-sidebar-gauche-responsive.md)
