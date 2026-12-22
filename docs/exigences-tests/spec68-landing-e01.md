---
id: "SPEC68-LANDING-E01"
titre: "Exigence de test — E2E-LAND-01"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — E2E-LAND-01

## Contexte

La landing ArduinoBlock Studio présente le produit avant l’accès à l’éditeur.

## Objectifs

Vérifier le comportement défini par SPEC-68.

## Description

La page d’accueil expose les métadonnées sociales, le logo, la carte Uno et les captures de l’éditeur. Le bouton d’en-tête mène à la connexion, celui du contenu ouvre la démo.

- Fichier de test : [`tests/e2e/landing.spec.ts`](../../tests/e2e/landing.spec.ts)
- Nom / identification : `E2E-LAND-01: the homepage is the landing page and its calls to action open the editor`
- Identifiant : `SPEC68-LANDING-E01`

## Contraintes et limites

L’environnement de test ne valide pas le téléversement sur une carte physique.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)
