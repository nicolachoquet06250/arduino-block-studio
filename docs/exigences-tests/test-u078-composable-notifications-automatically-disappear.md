---
id: "TEST-U078"
titre: "Exigence de test — composable: notifications automatically disappear after three seconds"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — composable: notifications automatically disappear after three seconds

## Contexte

Ce scénario de catégorie **unitaire/composable Vitest** protège le comportement de l'éditeur sur les gestes tactiles, la zone corbeille et les composables associés.

## Objectifs

Vérifier automatiquement le comportement suivant : **composable: notifications automatically disappear after three seconds**.

## Description

### Exigence vérifiable

L'implémentation doit respecter le scénario **TEST-U078**, avec les préconditions, événements et assertions précisés dans le fichier de test lié. L'échec du test doit bloquer le pipeline de publication.

### Implémentation du test

- Fichier de test : [`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts)
- Nom / identification : `composable: notifications automatically disappear after three seconds`
- Classification : unitaire/composable Vitest
- Préconditions : stores ou page initialisés, contexte isolé des autres tests
- Résultat attendu : toutes les assertions du test correspondant réussissent.

### Traçabilité

Une exigence par cas, conservée dans le registre du dépôt.

## Contraintes et limites

Les assertions ciblent le comportement implémenté ; les E2E tactiles Chromium ne remplacent pas les tests sur téléphone physique.

## Validation

Exécuter `npm run test:unit -- --testNamePattern "composable: notifications automatically disappear after three seconds"` puis `npm run test:requirements:check`.

## Références

[`tests/unit/composables.test.ts`](../../tests/unit/composables.test.ts) · [Registre](README.md)
