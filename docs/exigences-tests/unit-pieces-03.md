---
id: "UNIT-PIECES-03"
titre: "Exigence de test — suspendre une condition masque les branches associées sans supprimer les enfants"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — suspendre une condition masque les branches associées sans supprimer les enfants

## Contexte

Les branches Sinon si et Sinon suivent leur condition dans la liste des instructions.

## Objectifs

Préserver la validité du code produit et le reste de la boucle.

## Description

Désactiver une condition puis une boucle, vérifier les identifiants actifs, le code et la restauration des enfants après réactivation. Contrôler le refus pour un identifiant inconnu et une déclaration.

- Fichier de test : [`tests/unit/blockPieces.test.ts`](../../tests/unit/blockPieces.test.ts)
- Nom / identification : `UNIT-PIECES-03: suspendre une condition masque les branches associées sans supprimer les enfants`

## Contraintes et limites

Les définitions et les paramètres de fonctions et les déclarations de variables ou de constantes restent disponibles.

## Validation

Exécuter `npx vitest run tests/unit/blockPieces.test.ts -t "UNIT-PIECES-03"`.

## Références

[SPEC-06](../specifications/06-blocs-structure.md) · [Index des exigences](README.md)
