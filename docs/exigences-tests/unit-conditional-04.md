---
id: "UNIT-CONDITIONAL-04"
titre: "Exigence de test — does not allow moving a branch away from its if or into a sealed gap"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Exigence de test — does not allow moving a branch away from its if or into a sealed gap

## Contexte

Exigence associée au test unitaire Vitest « does not allow moving a branch away from its if or into a sealed gap ».

## Objectifs

Vérifier automatiquement : does not allow moving a branch away from its if or into a sealed gap.

## Description

### Exigence vérifiable

Le test UNIT-CONDITIONAL-04 doit valider le cas fonctionnel relatif aux blocs conditionnels ou références. Toute évolution doit synchroniser le test et le présent document.

### Implémentation du test

- Fichier de test : [`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts)
- Nom / identification : `does not allow moving a branch away from its if or into a sealed gap`
- Classification : Vitest / unité
- Préconditions : Pinia réinitialisé dans beforeEach
- Résultat attendu : les assertions du scénario associé sont satisfaites.

### Traçabilité

Le document correspond à un seul cas de test et référence un fichier source.

## Contraintes et limites

Les tests unitaires ne constituent pas une simulation d’une carte Arduino réelle.

## Validation

Exécuter npm run test:unit et contrôler le scénario « does not allow moving a branch away from its if or into a sealed gap ».

## Références

[`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts) · [Index des exigences](README.md)
