---
id: "UNIT-CONDITIONAL-07"
titre: "Exigence de test — drops a variable as a locked usage in a numeric slot without moving its source"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Exigence de test — drops a variable as a locked usage in a numeric slot without moving its source

## Contexte

Exigence associée au test unitaire Vitest « drops a variable as a locked usage in a numeric slot without moving its source ».

## Objectifs

Vérifier automatiquement : drops a variable as a locked usage in a numeric slot without moving its source.

## Description

### Exigence vérifiable

Le test UNIT-CONDITIONAL-07 doit valider le cas fonctionnel relatif aux blocs conditionnels ou références. Toute évolution doit synchroniser le test et le présent document.

### Implémentation du test

- Fichier de test : [`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts)
- Nom / identification : `drops a variable as a locked usage in a numeric slot without moving its source`
- Classification : Vitest / unité
- Préconditions : Pinia réinitialisé dans beforeEach
- Résultat attendu : les assertions du scénario associé sont satisfaites.

### Traçabilité

Le document correspond à un seul cas de test et référence un fichier source.

## Contraintes et limites

Les tests unitaires ne constituent pas une simulation d’une carte Arduino réelle.

## Validation

Exécuter npm run test:unit et contrôler le scénario « drops a variable as a locked usage in a numeric slot without moving its source ».

## Références

[`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts) · [Index des exigences](README.md)
