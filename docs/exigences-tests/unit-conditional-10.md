---
id: "UNIT-CONDITIONAL-10"
titre: "Exigence de test — runs numeric comparisons and resolves variable and constant usages in the simulator"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Exigence de test — runs numeric comparisons and resolves variable and constant usages in the simulator

## Contexte

Exigence associée au test unitaire Vitest « runs numeric comparisons and resolves variable and constant usages in the simulator ».

## Objectifs

Vérifier automatiquement : runs numeric comparisons and resolves variable and constant usages in the simulator.

## Description

### Exigence vérifiable

Le test UNIT-CONDITIONAL-10 doit valider le cas fonctionnel relatif aux blocs conditionnels ou références. Toute évolution doit synchroniser le test et le présent document.

### Implémentation du test

- Fichier de test : [`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts)
- Nom / identification : `runs numeric comparisons and resolves variable and constant usages in the simulator`
- Classification : Vitest / unité
- Préconditions : Pinia réinitialisé dans beforeEach
- Résultat attendu : les assertions du scénario associé sont satisfaites.

### Traçabilité

Le document correspond à un seul cas de test et référence un fichier source.

## Contraintes et limites

Les tests unitaires ne constituent pas une simulation d’une carte Arduino réelle.

## Validation

Exécuter npm run test:unit et contrôler le scénario « runs numeric comparisons and resolves variable and constant usages in the simulator ».

## Références

[`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts) · [Index des exigences](README.md)
