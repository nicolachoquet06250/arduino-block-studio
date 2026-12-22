---
id: "E2E-D16"
titre: "Exigence de test — an existing block exposes temporary trash zone and drops to delete"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — an existing block exposes temporary trash zone and drops to delete

## Contexte

Ce scénario de catégorie **E2E Playwright** protège le comportement de l'éditeur sur les gestes tactiles, la zone corbeille et les composables associés.

## Objectifs

Vérifier automatiquement le comportement suivant : **an existing block exposes temporary trash zone and drops to delete**.

## Description

### Exigence vérifiable

Le test place le dernier bloc dans la zone visible avant de mesurer les coordonnées du glisser-déposer pour tenir compte de l’animation du panneau gauche. L'implémentation doit respecter le scénario **E2E-D16**, avec les préconditions, événements et assertions précisés dans le fichier de test lié. L'échec du test doit bloquer le pipeline de publication.

### Implémentation du test

- Fichier de test : [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- Nom / identification : `an existing block exposes temporary trash zone and drops to delete`
- Classification : E2E Playwright
- Préconditions : stores ou page initialisés, contexte isolé des autres tests
- Résultat attendu : toutes les assertions du test correspondant réussissent.

### Traçabilité

Une exigence par cas, conservée dans le registre du dépôt.

## Contraintes et limites

Les assertions ciblent le comportement implémenté ; les E2E tactiles Chromium ne remplacent pas les tests sur téléphone physique.

## Validation

Exécuter `npm run test:e2e -- --grep "E2E-D16"` puis `npm run test:requirements:check`.

## Références

[`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts) · [Registre](README.md)
