---
id: "TEST-U267"
titre: "Exigence de test — documentation pages also wait for the initial splash before rendering"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — documentation pages also wait for the initial splash before rendering

## Contexte

L'application Vue est servie sur une page HTML contenant un écran de chargement initial.

## Objectifs

Le chargement dynamique de DocsPage doit respecter les mêmes conditions de disparition.

## Description

### Exigence vérifiable

Le scénario **TEST-U267** doit satisfaire : Le chargement dynamique de DocsPage doit respecter les mêmes conditions de disparition.

### Implémentation du test

- Fichier de test : [`tests/e2e/loading.spec.ts`](../../tests/e2e/loading.spec.ts)
- Nom / identification : `documentation pages also wait for the initial splash before rendering`
- Classification : E2E Playwright
- Préconditions : chargement initial de la page ou contexte de test isolé
- Résultat attendu : le chargement reste en position fixe au montage. Après au moins une seconde, le titre « Documentation ArduinoBlock Studio » est visible dans l’accueil et l’écran de chargement a disparu.

## Contraintes et limites

Le progrès est indéterminé : aucun pourcentage de chargement n'est simulé.

## Validation

Exécuter la suite concernée et `npm run test:requirements:check`.

## Références

[Source](../../app/services/appLoading.ts) · [Spécification](../specifications/startup-loading-overlay.md)
