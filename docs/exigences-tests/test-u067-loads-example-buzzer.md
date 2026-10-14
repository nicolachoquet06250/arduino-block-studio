---
id: "TEST-U067"
titre: "Exigence de test — loads example buzzer"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — loads example buzzer

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « loads example buzzer ».

## Objectifs

Vérifier automatiquement le comportement : loads example buzzer.

## Description

### Exigence vérifiable

Le test **TEST-U067** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts)
- Nom / identification : `loads example buzzer`
- Classification : test unitaire (Vitest)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(store.blocks.map(b => b.key)).toEqual(['setup', 'loop'])
expect(store.blockCount).toBeGreaterThan(2)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:unit -- tests/unit/workspace.test.ts` et contrôler le cas `loads example buzzer`.

## Références

[`tests/unit/workspace.test.ts`](../../tests/unit/workspace.test.ts) · [Index des exigences](README.md)
