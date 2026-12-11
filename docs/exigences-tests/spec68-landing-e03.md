---
id: "SPEC68-LANDING-E03"
titre: "Exigence de test — landing page: mobile buttons and single-line ellipsis browser bar"
type: specification
statut: implémenté
mise_a_jour: 2026-12-11
---

# Exigence de test — landing page: mobile buttons and single-line ellipsis browser bar

## Contexte

En mobile, les boutons d'action de la landing gardaient leur taille desktop
(police 18-20 px, grands paddings) et paraissaient énormes ; le texte de la
fausse barre d'adresse du cadre navigateur du hero passait à la ligne au lieu
d'être croppé en ellipsis.

## Objectifs

Valider le rendu mobile de la landing à 390 px de large.

## Description

### Scénario associé

- Fichier de test : [`tests/e2e/landing.spec.ts`](../../tests/e2e/landing.spec.ts)
- Nom / identification : `E2E-LAND-03: mobile landing has proportionate buttons and a single-line ellipsis browser bar`
- Résultat attendu : aucun débordement horizontal, boutons d'action d'au plus
  56 px de haut et contenus dans la largeur du viewport, fausse barre
  d'adresse sur une seule ligne (`nowrap` + `text-overflow: ellipsis`, texte
  effectivement croppé), liste de confiance mise à jour visible.

## Contraintes et limites

Le rendu desktop (> 640 px) ne doit pas changer.

## Validation

Exécuter `npm run test:e2e`.

## Références

[`SPEC-68`](../specifications/68-landing-page.md) · [Index des exigences](README.md)
