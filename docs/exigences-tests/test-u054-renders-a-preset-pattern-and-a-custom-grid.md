---
id: "TEST-U054"
titre: "Exigence de test — renders a preset pattern and a custom grid"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — renders a preset pattern and a custom grid

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « renders a preset pattern and a custom grid ».

## Objectifs

Vérifier automatiquement le comportement : renders a preset pattern and a custom grid.

## Description

### Exigence vérifiable

Le test **TEST-U054** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/unit/simulator.test.ts`](../../tests/unit/simulator.test.ts)
- Nom / identification : `renders a preset pattern and a custom grid`
- Classification : test unitaire (Vitest)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(sim.matrix).toHaveLength(64)
expect(sim.matrix.filter(v => v === 1).length).toBeGreaterThan(10)
expect(sim.matrixName).toBe('Pixel')
expect(sim.matrix[1]).toBe(1)
expect(sim.serialLines.at(-1)).toBe('A0=999')
expect(sim.serialLines).toHaveLength(0)
expect(sim.servoAngle).toBe(0)
expect(sim.servoMoved).toBe(false)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:unit -- tests/unit/simulator.test.ts` et contrôler le cas `renders a preset pattern and a custom grid`.

## Références

[`tests/unit/simulator.test.ts`](../../tests/unit/simulator.test.ts) · [Index des exigences](README.md)
