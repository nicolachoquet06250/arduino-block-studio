---
id: "SPEC68-LANDING-E03"
titre: "Exigence de test — E2E-LAND-03"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — E2E-LAND-03

## Contexte

La landing ArduinoBlock Studio présente le produit avant l’accès à l’éditeur.

## Objectifs

Vérifier le comportement défini par SPEC-68.

## Description

Le menu mobile s’ouvre, se ferme avec Échap et donne accès à l’ancre Fonctionnalités.

- Fichier de test : [`tests/e2e/landing.spec.ts`](../../tests/e2e/landing.spec.ts)
- Nom / identification : `E2E-LAND-03: mobile navigation opens and exposes the features anchor`
- Identifiant : `SPEC68-LANDING-E03`

## Contraintes et limites

L’environnement de test ne valide pas le téléversement sur une carte physique.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)
