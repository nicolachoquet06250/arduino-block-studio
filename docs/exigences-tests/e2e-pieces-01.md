---
id: "E2E-PIECES-01"
titre: "Exigence de test — une pièce expression s’emboîte et reste utilisable comme valeur"
type: specification
statut: implémenté
mise_a_jour: "2026-12-23"
---

# Exigence de test — une pièce expression s’emboîte et reste utilisable comme valeur

## Contexte

Les expressions utilisent les mêmes encoches que les instructions dans la zone de montage.

## Objectifs

Conserver la possibilité de déposer une valeur dans un champ à la souris ou au doigt.

## Description

Ajouter Lire entrée analogique et Attendre. Comparer les découpes, les marges du titre et la saillie du tenon dans les deux thèmes. Vérifier que le tenon de 11 px traverse un écart de 2 px, y compris sur téléphone. Déposer la lecture dans le champ Durée. Vérifier la broche A0 et la présence de la source.

- Fichier de test : [`tests/e2e/dropMagnet.spec.ts`](../../tests/e2e/dropMagnet.spec.ts)
- Nom / identification : `E2E-PIECES-01: une pièce expression s’emboîte et reste utilisable comme valeur`

## Contraintes et limites

Le contrôle géométrique porte sur deux pièces représentatives. Le test unitaire UNIT-PIECES-01 parcourt les 75 types.

## Validation

Exécuter `npx playwright test tests/e2e/dropMagnet.spec.ts -g E2E-PIECES-01`.

## Références

[SPEC-04](../specifications/04-deplacement-imbrication.md) · [UNIT-PIECES-01](unit-pieces-01.md)
