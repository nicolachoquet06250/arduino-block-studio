---
id: "E2E-D17"
titre: "Exigence de test — dragging a new block from palette never offers trash deletion"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — dragging a new block from palette never offers trash deletion

## Contexte

Ce scénario de catégorie **E2E Playwright** protège le comportement de l'éditeur sur les gestes tactiles, la zone corbeille et les composables associés.

## Objectifs

Vérifier automatiquement le comportement suivant : **dragging a new block from palette never offers trash deletion**.

## Description

### Exigence vérifiable

L'implémentation doit respecter le scénario **E2E-D17**, avec les préconditions, événements et assertions précisés dans le fichier de test lié. L'échec du test doit bloquer le pipeline de publication.

### Implémentation du test

- Fichier de test : [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- Nom / identification : `dragging a new block from palette never offers trash deletion`
- Classification : E2E Playwright
- Préconditions : stores ou page initialisés, contexte isolé des autres tests
- Résultat attendu : toutes les assertions du test correspondant réussissent.

### Traçabilité

Une exigence par cas, conservée dans le registre du dépôt.

## Contraintes et limites

Les assertions ciblent le comportement implémenté ; les E2E tactiles Chromium ne remplacent pas les tests sur téléphone physique.

## Validation

Exécuter `npm run test:e2e -- --grep "E2E-D17"` puis `npm run test:requirements:check`.

## Références

[`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts) · [Registre](README.md)
