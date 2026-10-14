---
id: "TEST-U058"
titre: "Exigence de test — creates a block with independent default field arrays"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — creates a block with independent default field arrays

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « creates a block with independent default field arrays ».

## Objectifs

Vérifier automatiquement le comportement : creates a block with independent default field arrays.

## Description

### Exigence vérifiable

Le test **TEST-U058** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)
- Nom / identification : `creates a block with independent default field arrays`
- Classification : test unitaire (Vitest)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(store.togglePixel(first, 2)).toBe(true)
expect(store.findBlock(first)?.fields.grid).toHaveProperty('2', 1)
expect(store.findBlock(second)?.fields.grid).toHaveProperty('2', 0)
expect(store.blockCount).toBe(2)
expect(store.updateField(id, 'state', 'HIGH')).toBe(true)
expect(store.findBlock(id)?.fields.state).toBe('HIGH')
expect(store.updateField(id, 'unknown', 'bad')).toBe(false)
expect(store.moveBlock(id, setup)).toBe(true)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:unit -- tests/unit/workspace.test.ts` et contrôler le cas `creates a block with independent default field arrays`.

## Références

[`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts) · [Index des exigences](README.md)
