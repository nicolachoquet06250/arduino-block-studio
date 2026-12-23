---
id: "UNIT-DND-MAGNET-03"
titre: "Exigence de test — imbrication, cycles et chaînes conditionnelles"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — imbrication, cycles et chaînes conditionnelles

## Contexte

L’aimant suit les restrictions structurelles de l’arbre de blocs.

## Objectifs

Afficher une destination seulement si le magasin peut appliquer le dépôt à cet endroit.

## Description

Viser la bordure de la zone enfant pour insérer une instruction. Vérifier les exclusions des racines, des cycles et des insertions entre Si et Sinon. Vérifier les branches spécialisées, les retours de fonction et le bloc de paramètre.

- Fichier de test : [`tests/unit/dropMagnet.test.ts`](../../tests/unit/dropMagnet.test.ts)
- Nom / identification : `UNIT-DND-MAGNET-03: imbrication, cycles et chaînes conditionnelles`

## Contraintes et limites

Les règles de structure sont exercées sur un arbre Pinia en mémoire.

## Validation

Exécuter `npx vitest run tests/unit/dropMagnet.test.ts -t "UNIT-DND-MAGNET-03"`.

## Références

[SPEC-04](../specifications/04-deplacement-imbrication.md) · [Index des exigences](README.md)
