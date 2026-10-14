---
id: "TEST-U076"
titre: "Exigence de test — composable: touch cancellation after long press leaves the block tree unchanged"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — composable: touch cancellation after long press leaves the block tree unchanged

## Contexte

Ce scénario de catégorie **unitaire/composable Vitest** protège le comportement de l'éditeur sur les gestes tactiles, la zone corbeille et les composables associés.

## Objectifs

Vérifier automatiquement le comportement suivant : **composable: touch cancellation after long press leaves the block tree unchanged**.

## Description

### Exigence vérifiable

L'implémentation doit respecter le scénario **TEST-U076**, avec les préconditions, événements et assertions précisés dans le fichier de test lié. L'échec du test doit bloquer le pipeline de publication.

### Implémentation du test

- Fichier de test : [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- Nom / identification : `composable: touch cancellation after long press leaves the block tree unchanged`
- Classification : unitaire/composable Vitest
- Préconditions : stores ou page initialisés, contexte isolé des autres tests
- Résultat attendu : toutes les assertions du test correspondant réussissent.

### Traçabilité

Une exigence par cas, conservée dans le registre du dépôt.

## Contraintes et limites

Les assertions ciblent le comportement implémenté ; les E2E tactiles Chromium ne remplacent pas les tests sur téléphone physique.

## Validation

Exécuter `npm run test:unit -- --testNamePattern "composable: touch cancellation after long press leaves the block tree unchanged"` puis `npm run test:requirements:check`.

## Références

[`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts) · [Registre](README.md)
