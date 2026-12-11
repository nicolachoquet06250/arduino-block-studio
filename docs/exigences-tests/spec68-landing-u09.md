---
id: "SPEC68-LANDING-U09"
titre: "Exigence de test — COMP-LANDING-06"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — COMP-LANDING-06

## Contexte

La landing ArduinoBlock Studio présente le produit avant l’accès à l’éditeur.

## Objectifs

Vérifier le comportement défini par SPEC-68.

## Description

Système est le défaut ; les choix manuels persistent et le retour à Système efface la préférence.
Les radios Clair, Système et Sombre sont dans cet ordre et affichent trois SVG.

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-06: defaults to System, persists overrides and clears them on return to System`
- Identifiant : `SPEC68-LANDING-U09`

## Contraintes et limites

L’environnement de test ne valide pas le téléversement sur une carte physique.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)
