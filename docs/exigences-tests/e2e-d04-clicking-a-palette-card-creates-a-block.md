---
id: "E2E-D04"
titre: "Exigence de test — clicking a palette card creates a block"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — clicking a palette card creates a block

## Contexte

Exigence associée au test E2E Playwright intitulé « clicking a palette card creates a block ».

## Objectifs

Vérifier automatiquement le comportement : clicking a palette card creates a block.

## Description

### Exigence vérifiable

Le test **E2E-D04** doit réussir dans son contexte d’exécution **desktop Chromium**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- Nom / identification : `clicking a palette card creates a block`
- Classification : E2E Playwright
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
await expect(cards(page)).toHaveCount(8)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:e2e -- --grep "E2E-D04"`.

## Références

[`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts) · [Index des exigences](README.md)
