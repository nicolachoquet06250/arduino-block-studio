---
id: "ADV2-U04"
titre: "Exigence de test — new blocks: debounce EEPROM and I2C generate helpers and maintain simulated state"
type: specification
statut: implémenté
mise_a_jour: 2026-10-16
---

# Exigence de test — new blocks: debounce EEPROM and I2C generate helpers and maintain simulated state

## Contexte

Les dix nouveaux blocs doivent être compatibles avec les expressions typées, le générateur C++ et la simulation.

## Objectifs

Vérifier le cas « new blocks: debounce EEPROM and I2C generate helpers and maintain simulated state » sans régression.

## Description

### Réalisation automatisée

- Fichier de test : [`tests/unit/tenNewBlocks.test.ts`](../../tests/unit/tenNewBlocks.test.ts)
- Nom / identification : `new blocks: debounce EEPROM and I2C generate helpers and maintain simulated state`
- Identifiant : `ADV2-U04`
- Niveau : Vitest unitaire
- Préconditions : Store Pinia isolé
- Résultat attendu : toutes les assertions associées doivent réussir

## Contraintes et limites

La simulation ne garantit pas le comportement matériel sur carte réelle.

## Validation

Exécuter `npm run test:unit`, `npm run test:requirements:check` et la CI.

## Références

[Test](../../tests/unit/tenNewBlocks.test.ts) · [Documentation des blocs](../blocks/README.md) · [Registre](README.md)
