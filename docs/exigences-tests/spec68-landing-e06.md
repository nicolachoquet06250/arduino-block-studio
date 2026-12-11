---
id: "SPEC68-LANDING-E06"
titre: "Exigence de test — E2E-LAND-06"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — E2E-LAND-06

## Contexte

La landing ArduinoBlock Studio présente le produit avant l’accès à l’éditeur.

## Objectifs

Vérifier le comportement défini par SPEC-68.

## Description

Le carré de sélection glisse entre les crans sans retarder le changement de thème. Avec la réduction des animations il se repositionne sans transition. Si le thème de l’appareil change alors que Système est actif, le carré reste immobile.

- Fichier de test : [`tests/e2e/landing.spec.ts`](../../tests/e2e/landing.spec.ts)
- Nom / identification : `E2E-LAND-06: the theme indicator slides without delaying the theme and respects reduced motion`
- Identifiant : `SPEC68-LANDING-E06`

## Contraintes et limites

L’environnement de test ne valide pas le téléversement sur une carte physique.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)
