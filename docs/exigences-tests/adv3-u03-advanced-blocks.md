---
id: "ADV3-U03"
titre: "Exigence de test — advanced blocks: nonblocking timers generate rollover-safe millis guards"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — advanced blocks: nonblocking timers generate rollover-safe millis guards

## Contexte

Les onze nouvelles fonctionnalités Arduino sont soumises à la traçabilité et aux validations automatisées.

## Objectifs

Valider « advanced blocks: nonblocking timers generate rollover-safe millis guards ».

## Description

### Réalisation automatisée

- Fichier de test : [`tests/unit/elevenAdvancedBlocks.test.ts`](../../tests/unit/elevenAdvancedBlocks.test.ts)
- Nom / identification : `advanced blocks: nonblocking timers generate rollover-safe millis guards`
- Identifiant : `ADV3-U03`
- Niveau : Vitest unitaire
- Préconditions : application ou store isolé
- Résultat attendu : assertions réussies

## Contraintes et limites

La simulation pédagogique ne valide pas le comportement physique du matériel.

## Validation

Exécuter les tests associés et le pipeline GitHub Actions avant fusion.

## Références

[Test](../../tests/unit/elevenAdvancedBlocks.test.ts) · [Spécification](../specifications/52-onze-blocs-avances.md) · [Registre](README.md)
