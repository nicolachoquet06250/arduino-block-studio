---
id: "SPEC68-LANDING-U03"
titre: "Exigence de test — COMP-LANDING-03"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — COMP-LANDING-03

## Contexte

La landing ArduinoBlock Studio présente le produit avant l’accès à l’éditeur.

## Objectifs

Vérifier le comportement défini par SPEC-68.

## Description

« Tarifs » cible `#tarifs`. La section présente les prix mensuels de Maker et Classe & Pro, le badge « Le plus choisi » de Maker et le tableau « Comparatif détaillé ».

- Fichier de test : [`tests/components/landingPage.test.ts`](../../tests/components/landingPage.test.ts)
- Nom / identification : `COMP-LANDING-03: shows the SaaS pricing section from the mockup`
- Identifiant : `SPEC68-LANDING-U03`

## Contraintes et limites

L’environnement de test ne valide pas le téléversement sur une carte physique.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)
