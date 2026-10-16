---
id: "ADV3-U01"
titre: "Exigence de test — advanced blocks: bitwise expressions have exact Arduino types and simulated arithmetic"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — advanced blocks: bitwise expressions have exact Arduino types and simulated arithmetic

## Contexte

Les onze nouvelles fonctionnalités Arduino sont soumises à la traçabilité et aux validations automatisées.

## Objectifs

Valider « advanced blocks: bitwise expressions have exact Arduino types and simulated arithmetic ».

## Description

### Réalisation automatisée

- Fichier de test : [`tests/unit/elevenAdvancedBlocks.test.ts`](../../tests/unit/elevenAdvancedBlocks.test.ts)
- Nom / identification : `advanced blocks: bitwise expressions have exact Arduino types and simulated arithmetic`
- Identifiant : `ADV3-U01`
- Niveau : Vitest unitaire
- Préconditions : application ou store isolé
- Résultat attendu : assertions réussies

## Contraintes et limites

La simulation pédagogique ne valide pas le comportement physique du matériel.

## Validation

Exécuter les tests associés et le pipeline GitHub Actions avant fusion.

## Références

[Test](../../tests/unit/elevenAdvancedBlocks.test.ts) · [Spécification](../specifications/52-onze-blocs-avances.md) · [Registre](README.md)
