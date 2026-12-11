---
id: "SPEC68-LANDING-U10"
titre: "Exigence de test — COMP-LANDING-07"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — COMP-LANDING-07

## Contexte

La landing ArduinoBlock Studio présente le produit avant l’accès à l’éditeur.

## Objectifs

Vérifier le comportement défini par SPEC-68.

## Description

Le thème peut être changé pour la visite en cours malgré un stockage indisponible.

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-07: explicit selection still works when storage is blocked`
- Identifiant : `SPEC68-LANDING-U10`

## Contraintes et limites

L’environnement de test ne valide pas le téléversement sur une carte physique.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)
