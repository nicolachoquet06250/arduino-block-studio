---
id: "TEST-U057"
titre: "Exigence de test — loads the complete blink example recursively"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — loads the complete blink example recursively

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « loads the complete blink example recursively ».

## Objectifs

Vérifier automatiquement le comportement : loads the complete blink example recursively.

## Description

### Exigence vérifiable

Le test **TEST-U057** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)
- Nom / identification : `loads the complete blink example recursively`
- Classification : test unitaire (Vitest)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(store.blocks).toHaveLength(2)
expect(store.blockCount).toBe(7)
expect(store.findBlock('d2')?.fields.state).toBe('LOW')
expect(store.togglePixel(first, 2)).toBe(true)
expect(store.findBlock(first)?.fields.grid).toHaveProperty('2', 1)
expect(store.findBlock(second)?.fields.grid).toHaveProperty('2', 0)
expect(store.blockCount).toBe(2)
expect(store.updateField(id, 'state', 'HIGH')).toBe(true)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:unit -- tests/unit/workspace.test.ts` et contrôler le cas `loads the complete blink example recursively`.

## Références

[`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts) · [Index des exigences](README.md)
