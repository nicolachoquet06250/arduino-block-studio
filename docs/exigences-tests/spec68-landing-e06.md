---
id: "SPEC68-LANDING-E06"
titre: "Exigence de test — E2E-LAND-06"
type: specification
statut: implémenté
mise_a_jour: 2026-12-22
---

# Exigence de test — E2E-LAND-06

## Contexte

Le sélecteur de thème de l’accueil indique le choix actif par un témoin mobile.

## Objectifs

Vérifier que le thème s’applique sans attendre la fin du déplacement du témoin.

## Description

Quand « Système » est actif, le changement de thème de l’appareil laisse le témoin immobile. Au choix de « Sombre », le fond passe immédiatement à `#0a0f1e` pendant que le témoin glisse. Avec la réduction des animations, le retour à « Clair » rétablit le fond `#f6f8fb` et repositionne le témoin sans transition.

- Fichier de test : [`tests/e2e/landing.spec.ts`](../../tests/e2e/landing.spec.ts)
- Nom / identification : `E2E-LAND-06: the theme indicator slides without delaying the theme and respects reduced motion`
- Identifiant : `SPEC68-LANDING-E06`

## Contraintes et limites

Le test pilote la transition CSS dans Chromium et vérifie la position intermédiaire à 90 ms.

## Validation

Exécuter le test lié et `npm run test:requirements:check`.

## Références

[Spécification SPEC-68](../specifications/68-landing-page.md) · [Registre](README.md)
