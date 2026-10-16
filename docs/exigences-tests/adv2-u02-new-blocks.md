---
id: "ADV2-U02"
titre: "Exigence de test — new blocks: declared arrays support bounded reads and writes in code and simulation"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — new blocks: declared arrays support bounded reads and writes in code and simulation

## Contexte

Les dix nouveaux blocs doivent être compatibles avec les expressions typées, le générateur C++ et la simulation.

## Objectifs

Vérifier le cas « new blocks: declared arrays support bounded reads and writes in code and simulation » sans régression.

## Description

### Réalisation automatisée

- Fichier de test : [`tests/unit/tenNewBlocks.test.ts`](../../tests/unit/tenNewBlocks.test.ts)
- Nom / identification : `new blocks: declared arrays support bounded reads and writes in code and simulation`
- Identifiant : `ADV2-U02`
- Niveau : Vitest unitaire
- Préconditions : Store Pinia isolé
- Résultat attendu : toutes les assertions associées doivent réussir

## Contraintes et limites

La simulation ne garantit pas le comportement matériel sur carte réelle.

## Validation

Exécuter `npm run test:unit`, `npm run test:requirements:check` et la CI.

## Références

[Test](../../tests/unit/tenNewBlocks.test.ts) · [Documentation des blocs](../blocks/README.md) · [Registre](README.md)
