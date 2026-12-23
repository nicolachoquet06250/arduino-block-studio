---
id: "SPEC68-LANDING-E02"
titre: "Exigence de test — E2E-LAND-02"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — E2E-LAND-02

## Contexte

La landing ArduinoBlock Studio présente le produit avant l’accès à l’éditeur.

## Objectifs

Vérifier le comportement défini par SPEC-68.

## Description

Entre 320 et 1 440 px, la page ne déborde pas horizontalement en clair comme en sombre. Les trois options du thème restent accessibles dans l’ordre, dans le menu mobile jusqu’à 800 px et dans l’en-tête au-delà.
À 1 440 px, l’en-tête mesure 88 px de haut, le titre est en 56 px et le bouton principal mesure environ 241 × 52 px.
À 390 px, l’en-tête mesure 140 px de haut, le titre est en 34 px et le bouton mesure 342 × 42 px.
Les dimensions de la capture inclinée et de la carte Uno superposée correspondent aux maquettes des deux formats.
Sans connexion, la mention « Sans compte · Sans installation » est visible à toutes les largeurs en sombre. En clair, elle apparaît uniquement jusqu’à 800 px.

- Fichier de test : [`tests/e2e/landing.spec.ts`](../../tests/e2e/landing.spec.ts)
- Nom / identification : `E2E-LAND-02: the landing hero never overflows horizontally`
- Identifiant : `SPEC68-LANDING-E02`

## Contraintes et limites

L’environnement de test ne valide pas le téléversement sur une carte physique.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)
