---
id: "TEST-U063"
titre: "Exigence de test — removes all nested blocks and clears the workspace"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — removes all nested blocks and clears the workspace

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « removes all nested blocks and clears the workspace ».

## Objectifs

Vérifier automatiquement le comportement : removes all nested blocks and clears the workspace.

## Description

### Exigence vérifiable

Le test **TEST-U063** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)
- Nom / identification : `removes all nested blocks and clears the workspace`
- Classification : test unitaire (Vitest)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(store.removeBlock(id)).toBe(true)
expect(store.blockCount).toBe(1)
expect(store.blockCount).toBe(0)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:unit -- tests/unit/workspace.test.ts` et contrôler le cas `removes all nested blocks and clears the workspace`.

## Références

[`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts) · [Index des exigences](README.md)
