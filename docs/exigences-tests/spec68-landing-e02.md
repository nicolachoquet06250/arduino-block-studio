---
id: "SPEC68-LANDING-E02"
titre: "Exigence de test — E2E-LAND-02"
type: specification
statut: implémenté
mise_a_jour: 2026-12-20
---

# Exigence de test — E2E-LAND-02

## Contexte

La landing ArduinoBlock Studio présente le produit avant l’accès à l’éditeur.

## Objectifs

Vérifier le comportement défini par SPEC-68.

## Description

Aucun débordement horizontal entre 320 et 1440 pixels.
Les trois crans restent visibles, dans l’ordre et utilisables à 320 px — en mobile (≤ 800 px) dans le menu burger ouvert, le toggle d'en-tête étant masqué (demande Nicolas 2026-12-20), en desktop dans l'en-tête ; le bouton principal reste compact et haut de 44 px.

- Fichier de test : [`tests/e2e/landing.spec.ts`](../../tests/e2e/landing.spec.ts)
- Nom / identification : `E2E-LAND-02: the landing hero never overflows horizontally`
- Identifiant : `SPEC68-LANDING-E02`

## Contraintes et limites

L’environnement de test ne valide pas le téléversement sur une carte physique.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)
