---
id: "SPEC68-LANDING-E05"
titre: "Exigence de test — E2E-LAND-05"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — E2E-LAND-05

## Contexte

La landing ArduinoBlock Studio présente le produit avant l’accès à l’éditeur.

## Objectifs

Vérifier le comportement défini par SPEC-68.

## Description

Le fond suit les changements du système entre le clair (`#f6f8fb`) et le sombre (`#0b1321`). Le choix manuel prend la priorité et survit au rechargement.
Les flèches du clavier changent le cran et le pointeur peut sélectionner chaque option.

- Fichier de test : [`tests/e2e/landing.spec.ts`](../../tests/e2e/landing.spec.ts)
- Nom / identification : `E2E-LAND-05: system theme reacts live, and a manual override survives reload`
- Identifiant : `SPEC68-LANDING-E05`

## Contraintes et limites

L’environnement de test ne valide pas le téléversement sur une carte physique.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)
