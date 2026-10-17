---
id: "SPEC53-U12"
titre: "Exigence de test — specialized blocks: machine entry exit transitions reset and repeated states"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — specialized blocks: machine entry exit transitions reset and repeated states

## Contexte

Comportements pédagogiques des périphériques et limites des valeurs typées Arduino.

## Objectifs

Tester « specialized blocks: machine entry exit transitions reset and repeated states » avec des états isolés.

## Description

- Fichier de test : [`tests/unit/specializedBlocks.test.ts`](../../tests/unit/specializedBlocks.test.ts)
- Nom / identification : `specialized blocks: machine entry exit transitions reset and repeated states`
- Identifiant : `SPEC53-U12`
- Niveau : Vitest unitaire
- Préconditions : store Pinia isolé
- Résultat attendu : assertions réussies

## Contraintes et limites

La simulation ne garantit pas la précision des composants physiques.

## Validation

Exécuter `npm run test:unit` et `npm run test:coverage`.

## Références

[Test](../../tests/unit/specializedBlocks.test.ts) · [Documentation](../blocks/README.md)
