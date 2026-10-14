---
id: "TEST-U056"
titre: "Exigence de test — resets transient state but preserves potentiometer input"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — resets transient state but preserves potentiometer input

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « resets transient state but preserves potentiometer input ».

## Objectifs

Vérifier automatiquement le comportement : resets transient state but preserves potentiometer input.

## Description

### Exigence vérifiable

Le test **TEST-U056** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/unit/simulator.test.ts`](../../tests/unit/simulator.test.ts)
- Nom / identification : `resets transient state but preserves potentiometer input`
- Classification : test unitaire (Vitest)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(sim.servoAngle).toBe(0)
expect(sim.servoMoved).toBe(false)
expect(sim.potValue).toBe(400)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:unit -- tests/unit/simulator.test.ts` et contrôler le cas `resets transient state but preserves potentiometer input`.

## Références

[`tests/unit/simulator.test.ts`](../../tests/unit/simulator.test.ts) · [Index des exigences](README.md)
