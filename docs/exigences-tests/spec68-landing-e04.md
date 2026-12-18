---
id: "SPEC68-LANDING-E04"
titre: "Exigence de test — E2E-LAND-04"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — E2E-LAND-04

## Contexte

La landing ArduinoBlock Studio présente le produit avant l’accès à l’éditeur.

## Objectifs

Vérifier le comportement défini par SPEC-68.

## Description

Le lien câblage ouvre l’éditeur dans le mode correspondant, sans altérer le mode par défaut.

- Fichier de test : [`tests/e2e/landing.spec.ts`](../../tests/e2e/landing.spec.ts)
- Nom / identification : `E2E-LAND-04: no wiring buttons on the home, direct wiring URL still preselects wiring mode`
- Identifiant : `SPEC68-LANDING-E04`

## Contraintes et limites

L’environnement de test ne valide pas le téléversement sur une carte physique.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)
