---
id: "TEST-U062"
titre: "Exigence de test — blocks circular parenting and invalid destinations"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — blocks circular parenting and invalid destinations

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « blocks circular parenting and invalid destinations ».

## Objectifs

Vérifier automatiquement le comportement : blocks circular parenting and invalid destinations.

## Description

### Exigence vérifiable

Le test **TEST-U062** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)
- Nom / identification : `blocks circular parenting and invalid destinations`
- Classification : test unitaire (Vitest)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(store.moveBlock(id, id)).toBe(false)
expect(store.moveBlock(id, other)).toBe(false)
expect(store.addBlock('setup', {}, other)).toBeNull()
expect(store.addBlock('pin_mode', {}, 'invalid')).toBeNull()
expect(store.removeBlock(id)).toBe(true)
expect(store.blockCount).toBe(1)
expect(store.blockCount).toBe(0)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:unit -- tests/unit/workspace.test.ts` et contrôler le cas `blocks circular parenting and invalid destinations`.

## Références

[`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts) · [Index des exigences](README.md)
