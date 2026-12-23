---
id: "UNIT-DND-MAGNET-02"
titre: "Exigence de test — champs compatibles et opérandes imbriqués"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — champs compatibles et opérandes imbriqués

## Contexte

Le dépôt sur un champ copie une valeur de type compatible et conserve la déclaration source.

## Objectifs

Protéger le type du champ, les autres opérandes et la position de la déclaration.

## Description

Approcher une variable entière du champ d’une boucle booléenne puis d’un opérande d’addition. Refuser la première connexion et copier la variable dans l’opérande ciblé sans modifier son voisin ni déplacer la déclaration.

- Fichier de test : [`tests/unit/dropMagnet.test.ts`](../../tests/unit/dropMagnet.test.ts)
- Nom / identification : `UNIT-DND-MAGNET-02: champs compatibles et opérandes imbriqués`

## Contraintes et limites

Les deux opérandes possèdent des rectangles distincts dans le DOM de test.

## Validation

Exécuter `npx vitest run tests/unit/dropMagnet.test.ts -t "UNIT-DND-MAGNET-02"`.

## Références

[SPEC-04](../specifications/04-deplacement-imbrication.md) · [Index des exigences](README.md)
