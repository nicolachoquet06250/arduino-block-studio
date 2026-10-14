---
id: "E2E-T07"
titre: "Exigence de test — native long-press drag of existing block deletes only on trash release"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — native long-press drag of existing block deletes only on trash release

## Contexte

Ce scénario de catégorie **E2E Playwright** protège le comportement de l'éditeur sur les gestes tactiles, la zone corbeille et les composables associés.

## Objectifs

Vérifier automatiquement le comportement suivant : **native long-press drag of existing block deletes only on trash release**.

## Description

### Exigence vérifiable

L'implémentation doit respecter le scénario **E2E-T07**, avec les préconditions, événements et assertions précisés dans le fichier de test lié. L'échec du test doit bloquer le pipeline de publication.

### Implémentation du test

- Fichier de test : [`tests/e2e/touch.spec.ts`](../../tests/e2e/touch.spec.ts)
- Nom / identification : `native long-press drag of existing block deletes only on trash release`
- Classification : E2E Playwright
- Préconditions : stores ou page initialisés, contexte isolé des autres tests
- Résultat attendu : toutes les assertions du test correspondant réussissent.

### Traçabilité

Une exigence par cas, conservée dans le registre du dépôt.

## Contraintes et limites

Les assertions ciblent le comportement implémenté ; les E2E tactiles Chromium ne remplacent pas les tests sur téléphone physique.

## Validation

Exécuter `npm run test:e2e -- --grep "E2E-T07"` puis `npm run test:requirements:check`.

## Références

[`tests/e2e/touch.spec.ts`](../../tests/e2e/touch.spec.ts) · [Registre](README.md)
