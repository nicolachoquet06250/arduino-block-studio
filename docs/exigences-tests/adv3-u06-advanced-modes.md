---
id: "ADV3-U06"
titre: "Exigence de test — advanced blocks: all hardware command modes emit guarded AVR statements"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — advanced blocks: all hardware command modes emit guarded AVR statements

## Contexte

Couverture de l'ensemble des modes avancés de génération AVR et de simulation.

## Objectifs

Tester « advanced blocks: all hardware command modes emit guarded AVR statements ».

## Description

- Fichier de test : [`tests/unit/elevenAdvancedBlocks.test.ts`](../../tests/unit/elevenAdvancedBlocks.test.ts)
- Nom / identification : `advanced blocks: all hardware command modes emit guarded AVR statements`
- Identifiant : `ADV3-U06`
- Niveau : Vitest unitaire
- Préconditions : store Pinia isolé
- Résultat attendu : assertions réussies

## Contraintes et limites

Ces tests ne remplacent pas la vérification matérielle de la carte réelle.

## Validation

Exécuter `npm run test:unit` et `npm run test:coverage`.

## Références

[Tests](../../tests/unit/elevenAdvancedBlocks.test.ts) · [Documentation](../blocks/README.md)
