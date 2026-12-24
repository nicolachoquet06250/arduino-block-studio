---
id: "E2E-D31"
titre: "Exigence de test — category icons stay beside wrapped labels above palette results"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — category icons stay beside wrapped labels above palette results

## Contexte

Contrôle visuel automatisé de la navigation de catégories dans la palette ArduinoBlock Studio.

## Objectifs

Sur ordinateur, les icônes restent à gauche des libellés des vingt catégories. La navigation surplombe les résultats. Les raccourcis « Logique » et « E/S » ouvrent respectivement les conditions et les entrées/sorties.

## Description

### Exigence vérifiable

Sur une palette de 340 px, la navigation occupe les 302 px de largeur intérieure et les textes tiennent sur deux lignes au maximum. Chercher `delay` doit afficher « Attendre — 1000 ms ». Effacer la saisie rétablit les blocs d’E/S. La commande « Toutes les catégories » redonne accès aux comparaisons.

### Implémentation du test

- Fichier de test : [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- Nom / identification : `category icons stay beside wrapped labels above palette results`
- Classification : E2E Playwright
- Préconditions : application chargée dans le projet Chromium correspondant
- Le test vérifie les dimensions, l’alignement des libellés, les raccourcis et les valeurs des aperçus.

### Traçabilité

Ce document est lié à un seul cas de test.

## Contraintes et limites

Les mesures du navigateur simulé ne remplacent pas des essais sur les appareils physiques.

## Validation

Exécuter `npm run test:e2e -- --grep "E2E-D31"`.

## Références

[`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts) · [SPEC-02](../specifications/02-palette-categories.md) · [SPEC-22](../specifications/22-sidebar-gauche-responsive.md)
