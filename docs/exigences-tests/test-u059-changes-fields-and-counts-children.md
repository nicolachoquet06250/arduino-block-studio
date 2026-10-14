---
id: "TEST-U059"
titre: "Exigence de test — changes fields and counts children"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — changes fields and counts children

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « changes fields and counts children ».

## Objectifs

Vérifier automatiquement le comportement : changes fields and counts children.

## Description

### Exigence vérifiable

Le test **TEST-U059** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)
- Nom / identification : `changes fields and counts children`
- Classification : test unitaire (Vitest)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(store.blockCount).toBe(2)
expect(store.updateField(id, 'state', 'HIGH')).toBe(true)
expect(store.findBlock(id)?.fields.state).toBe('HIGH')
expect(store.updateField(id, 'unknown', 'bad')).toBe(false)
expect(store.moveBlock(id, setup)).toBe(true)
expect(store.blocks).toHaveLength(1)
expect(store.findBlock(id)?.parentId).toBe(setup)
expect(store.moveBlock(id)).toBe(true)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:unit -- tests/unit/workspace.test.ts` et contrôler le cas `changes fields and counts children`.

## Références

[`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts) · [Index des exigences](README.md)
