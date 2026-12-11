---
id: "SPEC68-LANDING-U06"
titre: "Exigence de test — COMP-LANDING-04"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — COMP-LANDING-04

## Contexte

La landing ArduinoBlock Studio présente le produit avant l’accès à l’éditeur.

## Objectifs

Vérifier le comportement défini par SPEC-68.

## Description

Les trois bénéfices sont présentés et le téléversement est limité aux navigateurs compatibles.

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-04: presents the three benefits without claiming universal hardware support`
- Identifiant : `SPEC68-LANDING-U06`

## Contraintes et limites

L’environnement de test ne valide pas le téléversement sur une carte physique.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)
