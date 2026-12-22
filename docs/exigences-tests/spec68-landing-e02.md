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

Aucun débordement horizontal entre 320 et 1440 pixels.
Les trois crans restent visibles, dans l’ordre et utilisables à 320 px — en mobile (≤ 800 px) dans le menu burger ouvert, le toggle d'en-tête étant masqué (demande Nicolas 2026-12-20), en desktop dans l'en-tête.
Le bouton principal mesure 54 px de haut sur ordinateur et 44 px en mobile. Sous 801 px, il conserve une marge de 24 px de chaque côté.
Sur le fond clair du bandeau, le titre et le sous-titre occupent une ligne à partir de 1280 px. À 390 px, ils occupent respectivement deux et trois lignes.
La carte Uno se place par rapport au coin supérieur gauche de la capture inclinée. Le décalage horizontal et vertical vaut 405 et 280 px à 1 440 px de largeur, puis 141 et 96 px à 390 px. La tolérance de 2 px couvre les arrondis du navigateur.

- Fichier de test : [`tests/e2e/landing.spec.ts`](../../tests/e2e/landing.spec.ts)
- Nom / identification : `E2E-LAND-02: the landing hero never overflows horizontally`
- Identifiant : `SPEC68-LANDING-E02`

## Contraintes et limites

L’environnement de test ne valide pas le téléversement sur une carte physique.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)
