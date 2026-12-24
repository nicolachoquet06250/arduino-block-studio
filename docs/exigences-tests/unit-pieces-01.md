---
id: "UNIT-PIECES-01"
titre: "Exigence de test — toutes les pièces du catalogue ont un fond SVG et une forme cohérente"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — toutes les pièces du catalogue ont un fond SVG et une forme cohérente

## Contexte

La bibliothèque comporte 75 blocs dans 20 catégories.

## Objectifs

Détecter tout bloc sans fond ou dont la forme ne correspond plus à sa structure.

## Description

Comparer les clés avec le catalogue, ouvrir chaque export et contrôler les dimensions de sa famille et le statut des conteneurs. Vérifier que les 34 expressions réutilisent toutes un fond de pièce à encoche haute et tenon inférieur, commun avec les instructions.

- Fichier de test : [`tests/unit/blockPieces.test.ts`](../../tests/unit/blockPieces.test.ts)
- Nom / identification : `UNIT-PIECES-01: toutes les pièces du catalogue ont un fond SVG et une forme cohérente`

## Contraintes et limites

Les dimensions des exports sont testées ici. Le navigateur vérifie la mise en page.

## Validation

Exécuter `npx vitest run tests/unit/blockPieces.test.ts -t "UNIT-PIECES-01"`.

## Références

[SPEC-06](../specifications/06-blocs-structure.md) · [Index des exigences](README.md)
