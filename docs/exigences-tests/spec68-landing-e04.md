---
id: "SPEC68-LANDING-E04"
titre: "Exigence de test — E2E-LAND-04"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — E2E-LAND-04

## Contexte

La landing ArduinoBlock Studio présente le produit avant l’accès à l’éditeur.

## Objectifs

Vérifier le comportement défini par SPEC-68.

## Description

« Voir le câblage » fait défiler la page jusqu’à `#cablage`. Un clic sur la capture ouvre la démo en mode câblage. La compilation et le téléversement sont désactivés et l’éditeur sans paramètre reste en mode Blocs.

- Fichier de test : [`tests/e2e/landing.spec.ts`](../../tests/e2e/landing.spec.ts)
- Nom / identification : `E2E-LAND-04: the wiring call to action opens the editor with wiring mode preselected`
- Identifiant : `SPEC68-LANDING-E04`

## Contraintes et limites

L’environnement de test ne valide pas le téléversement sur une carte physique.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)
