---
id: "SPEC68-LANDING-U03"
titre: "Exigence de test — COMP-LANDING-03"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — COMP-LANDING-03

## Contexte

La landing ArduinoBlock Studio présente le produit avant l’accès à l’éditeur.

## Objectifs

Vérifier le comportement défini par SPEC-68.

## Description

Les offres futures sont identifiées sans tarif ni assertion de popularité.

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-03: distinguishes the free editor from planned offers`
- Identifiant : `SPEC68-LANDING-U03`

## Contraintes et limites

L’environnement de test ne valide pas le téléversement sur une carte physique.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)
