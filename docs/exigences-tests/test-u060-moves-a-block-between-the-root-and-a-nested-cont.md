---
id: "TEST-U060"
titre: "Exigence de test — moves a block between the root and a nested container"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — moves a block between the root and a nested container

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « moves a block between the root and a nested container ».

## Objectifs

Vérifier automatiquement le comportement : moves a block between the root and a nested container.

## Description

### Exigence vérifiable

Le test **TEST-U060** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)
- Nom / identification : `moves a block between the root and a nested container`
- Classification : test unitaire (Vitest)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(store.moveBlock(id, setup)).toBe(true)
expect(store.blocks).toHaveLength(1)
expect(store.findBlock(id)?.parentId).toBe(setup)
expect(store.moveBlock(id)).toBe(true)
expect(store.blocks).toHaveLength(2)
expect(store.moveBlock(id1, null, 3)).toBe(true)
expect(store.blocks.map(b => b.id)).toEqual([id2, id3, id1])
expect(store.moveBlock(id1, null, 0)).toBe(true)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:unit -- tests/unit/workspace.test.ts` et contrôler le cas `moves a block between the root and a nested container`.

## Références

[`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts) · [Index des exigences](README.md)
