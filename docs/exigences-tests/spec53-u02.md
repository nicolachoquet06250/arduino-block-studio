---
id: "SPEC53-U02"
titre: "Exigence de test — specialized blocks: state machines accept only state branches and allow actions within states"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — specialized blocks: state machines accept only state branches and allow actions within states

## Contexte

Nouveaux blocs Arduino Uno, génération C++ AVR et contrôles d'imbrication.

## Objectifs

Vérifier « specialized blocks: state machines accept only state branches and allow actions within states » automatiquement.

## Description

- Fichier de test : [`tests/unit/specializedBlocks.test.ts`](../../tests/unit/specializedBlocks.test.ts)
- Nom / identification : `specialized blocks: state machines accept only state branches and allow actions within states`
- Identifiant : `SPEC53-U02`
- Niveau : Vitest unitaire
- Préconditions : stores Pinia isolés ou navigateur Chromium
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

Le simulateur ne remplace pas une vérification électrique sur la carte réelle.

## Validation

Exécuter les commandes GitHub Actions avant toute fusion.

## Références

[Test](../../tests/unit/specializedBlocks.test.ts) · [Blocs](../blocks/README.md) · [Spécification](../specifications/53-switch-guard-six-blocks.md)
