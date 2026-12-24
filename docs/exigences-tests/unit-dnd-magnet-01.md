---
id: "UNIT-DND-MAGNET-01"
titre: "Exigence de test — ordre et historique du dépôt entre deux blocs"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — ordre et historique du dépôt entre deux blocs

## Contexte

Survoler un espace entre deux instructions doit laisser le programme intact jusqu’au relâchement.

## Objectifs

Garantir que la position annoncée correspond à l’ordre des enfants après dépôt et que l’annulation restitue l’ordre initial.

## Description

Placer trois instructions dans Setup et viser successivement les deux côtés du même intervalle. Vérifier la détection à 18 px et l’absence d’aimantation au-delà. Déplacer la dernière instruction dans cet intervalle puis annuler en une opération.

- Fichier de test : [`tests/unit/dropMagnet.test.ts`](../../tests/unit/dropMagnet.test.ts)
- Nom / identification : `UNIT-DND-MAGNET-01: ordre et historique du dépôt entre deux blocs`

## Contraintes et limites

Les positions et dimensions des cartes sont simulées en pixels CSS.

## Validation

Exécuter `npx vitest run tests/unit/dropMagnet.test.ts -t "UNIT-DND-MAGNET-01"`.

## Références

[SPEC-04](../specifications/04-deplacement-imbrication.md) · [Index des exigences](README.md)
