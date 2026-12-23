---
id: "UNIT-DND-MAGNET-05"
titre: "Exigence de test — rayon tactile et annulation du geste"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — rayon tactile et annulation du geste

## Contexte

Le tactile utilise des coordonnées du viewport et une tolérance supérieure à celle de la souris.

## Objectifs

Permettre un lâcher approximatif au doigt sans provoquer de dépôt fantôme en cas d’annulation.

## Description

Simuler un appui long et une arrivée à 22 px de la zone enfant. Vérifier l’aimant tactile, le dépôt, l’absence d’attraction hors canevas et le nettoyage du geste annulé.

- Fichier de test : [`tests/unit/dropMagnet.test.ts`](../../tests/unit/dropMagnet.test.ts)
- Nom / identification : `UNIT-DND-MAGNET-05: rayon tactile et annulation du geste`

## Contraintes et limites

Une horloge simulée déclenche l’appui long. Le test fournit explicitement l’élément sous le doigt.

## Validation

Exécuter `npx vitest run tests/unit/dropMagnet.test.ts -t "UNIT-DND-MAGNET-05"`.

## Références

[SPEC-04](../specifications/04-deplacement-imbrication.md) · [Index des exigences](README.md)
