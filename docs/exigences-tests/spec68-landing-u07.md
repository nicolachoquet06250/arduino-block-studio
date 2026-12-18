---
id: "SPEC68-LANDING-U07"
titre: "Exigence de test — COMP-LANDING-05"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — COMP-LANDING-05

## Contexte

La landing ArduinoBlock Studio présente le produit avant l’accès à l’éditeur.

## Objectifs

Vérifier le comportement défini par SPEC-68.

## Description

La capture réelle du câblage et le lien direct vers son mode sont présents.

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-05: links the real wiring screenshot section directly to wiring mode`
- Identifiant : `SPEC68-LANDING-U07`

## Contraintes et limites

L’environnement de test ne valide pas le téléversement sur une carte physique.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)
