---
id: "E2E-DND-MAGNET-03"
titre: "Exigence de test — aimantation tactile à proximité d’un champ"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — aimantation tactile à proximité d’un champ

## Contexte

Un écran tactile laisse davantage de marge pour viser un champ avec le doigt.

## Objectifs

Valider le rayon tactile élargi et préserver la déclaration de la variable.

## Description

Maintenir la variable une seconde puis la déplacer à vingt-deux pixels du champ de durée. Vérifier le repère avant le lâcher et la référence après. Répéter sur tablette et mobile.

- Fichier de test : [`tests/e2e/dropMagnet.spec.ts`](../../tests/e2e/dropMagnet.spec.ts)
- Nom / identification : `E2E-DND-MAGNET-03: aimantation tactile à proximité d’un champ`

## Contraintes et limites

Le geste est produit par Chromium en émulation tactile sur les profils tablette et mobile.

## Validation

Après le build, exécuter `npx playwright test tests/e2e/dropMagnet.spec.ts -g "E2E-DND-MAGNET-03"`.

## Références

[SPEC-04](../specifications/04-deplacement-imbrication.md) · [Index des exigences](README.md)
