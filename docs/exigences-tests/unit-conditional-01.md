---
id: "UNIT-CONDITIONAL-01"
titre: "Exigence de test — accepts if, else-if, else as immediate siblings and nests instructions"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Exigence de test — accepts if, else-if, else as immediate siblings and nests instructions

## Contexte

Exigence associée au test unitaire Vitest « accepts if, else-if, else as immediate siblings and nests instructions ».

## Objectifs

Vérifier automatiquement : accepts if, else-if, else as immediate siblings and nests instructions.

## Description

### Exigence vérifiable

Le test UNIT-CONDITIONAL-01 doit valider le cas fonctionnel relatif aux blocs conditionnels ou références. Toute évolution doit synchroniser le test et le présent document.

### Implémentation du test

- Fichier de test : [`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts)
- Nom / identification : `accepts if, else-if, else as immediate siblings and nests instructions`
- Classification : Vitest / unité
- Préconditions : Pinia réinitialisé dans beforeEach
- Résultat attendu : les assertions du scénario associé sont satisfaites.

### Traçabilité

Le document correspond à un seul cas de test et référence un fichier source.

## Contraintes et limites

Les tests unitaires ne constituent pas une simulation d’une carte Arduino réelle.

## Validation

Exécuter npm run test:unit et contrôler le scénario « accepts if, else-if, else as immediate siblings and nests instructions ».

## Références

[`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts) · [Index des exigences](README.md)
