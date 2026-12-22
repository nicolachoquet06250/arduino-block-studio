---
id: "SPEC68-LANDING-U01"
titre: "Exigence de test — COMP-LANDING-01"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — COMP-LANDING-01

## Contexte

La landing ArduinoBlock Studio présente le produit avant l’accès à l’éditeur.

## Objectifs

Vérifier le comportement défini par SPEC-68.

## Description

Le titre, le pictogramme, l’illustration décorative de la carte Uno et la capture réelle de l’éditeur avec son texte alternatif sont présents.

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-01: renders the hero title with the real logo and the real editor screenshot`
- Identifiant : `SPEC68-LANDING-U01`

## Contraintes et limites

L’environnement de test ne valide pas le téléversement sur une carte physique.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)
