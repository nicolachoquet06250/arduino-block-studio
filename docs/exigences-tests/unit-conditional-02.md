---
id: "UNIT-CONDITIONAL-02"
titre: "Exigence de test — rejects orphan branches but accepts consecutive else-if blocks"
type: specification
statut: implémenté
mise_a_jour: 2026-10-14
---

# Exigence de test — rejects orphan branches but accepts consecutive else-if blocks

## Contexte

Exigence associée au test unitaire Vitest « rejects orphan branches but accepts consecutive else-if blocks ».

## Objectifs

Vérifier automatiquement : rejects orphan branches but accepts consecutive else-if blocks.

## Description

### Exigence vérifiable

Le test UNIT-CONDITIONAL-02 doit valider le cas fonctionnel relatif aux blocs conditionnels ou références. Toute évolution doit synchroniser le test et le présent document.

### Implémentation du test

- Fichier de test : [`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts)
- Nom / identification : `rejects orphan branches but accepts consecutive else-if blocks`
- Classification : Vitest / unité
- Préconditions : Pinia réinitialisé dans beforeEach
- Résultat attendu : les assertions du scénario associé sont satisfaites.

### Traçabilité

Le document correspond à un seul cas de test et référence un fichier source.

## Contraintes et limites

Les tests unitaires ne constituent pas une simulation d’une carte Arduino réelle.

## Validation

Exécuter npm run test:unit et contrôler le scénario « rejects orphan branches but accepts consecutive else-if blocks ».

## Références

[`tests/unit/conditionalBlocks.test.ts`](../../tests/unit/conditionalBlocks.test.ts) · [Index des exigences](README.md)
