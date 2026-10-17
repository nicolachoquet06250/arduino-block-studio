---
id: "SPEC53-U09"
titre: "Exigence de test — specialized blocks: every specialized mode can be instantiated and translated"
type: specification
statut: implémenté
mise_a_jour: 2026-10-17
---

# Exigence de test — specialized blocks: every specialized mode can be instantiated and translated

## Contexte

Nouveaux blocs Arduino Uno, génération C++ AVR et contrôles d'imbrication.

## Objectifs

Vérifier « specialized blocks: every specialized mode can be instantiated and translated » automatiquement.

## Description

- Fichier de test : [`tests/unit/specializedBlocks.test.ts`](../../tests/unit/specializedBlocks.test.ts)
- Nom / identification : `specialized blocks: every specialized mode can be instantiated and translated`
- Identifiant : `SPEC53-U09`
- Niveau : Vitest unitaire
- Préconditions : stores Pinia isolés ou navigateur Chromium
- Résultat attendu : toutes les assertions réussissent

## Contraintes et limites

Le simulateur ne remplace pas une vérification électrique sur la carte réelle.

## Validation

Exécuter les commandes GitHub Actions avant toute fusion.

## Références

[Test](../../tests/unit/specializedBlocks.test.ts) · [Blocs](../blocks/README.md) · [Spécification](../specifications/53-switch-guard-six-blocks.md)
