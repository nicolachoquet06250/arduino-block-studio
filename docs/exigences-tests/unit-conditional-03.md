---
id: "UNIT-CONDITIONAL-03"
titre: "Exigence de test — allows else-if to be placed between existing if and else but nothing else"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Exigence de test — allows else-if to be placed between existing if and else but nothing else

## Contexte

Exigence associée au test unitaire Vitest « allows else-if to be placed between existing if and else but nothing else ».

## Objectifs

Vérifier automatiquement : allows else-if to be placed between existing if and else but nothing else.

## Description

### Exigence vérifiable

Le test UNIT-CONDITIONAL-03 doit valider le cas fonctionnel relatif aux blocs conditionnels ou références. Toute évolution doit synchroniser le test et le présent document.

### Implémentation du test

- Fichier de test : [`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts)
- Nom / identification : `allows else-if to be placed between existing if and else but nothing else`
- Classification : Vitest / unité
- Préconditions : Pinia réinitialisé dans beforeEach
- Résultat attendu : les assertions du scénario associé sont satisfaites.

### Traçabilité

Le document correspond à un seul cas de test et référence un fichier source.

## Contraintes et limites

Les tests unitaires ne constituent pas une simulation d’une carte Arduino réelle.

## Validation

Exécuter npm run test:unit et contrôler le scénario « allows else-if to be placed between existing if and else but nothing else ».

## Références

[`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts) · [Index des exigences](README.md)
