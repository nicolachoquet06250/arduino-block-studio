---
id: "E2E-R11"
titre: "Exigence de test — workspace remains readable after adding blocks on mobile"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — workspace remains readable after adding blocks on mobile

## Contexte

Exigence associée au test E2E Playwright intitulé « workspace remains readable after adding blocks on mobile ».

## Objectifs

Vérifier automatiquement le comportement : workspace remains readable after adding blocks on mobile.

## Description

### Exigence vérifiable

Le test **E2E-R11** doit réussir dans son contexte d’exécution **mobile et tablette Chromium avec émulation tactile**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts)
- Nom / identification : `workspace remains readable after adding blocks on mobile`
- Classification : E2E Playwright
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
await expect(cards(page)).toHaveCount(2)
expect(b?.width).toBeGreaterThan(120)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:e2e -- --grep "E2E-R11"`.

## Références

[`tests/e2e/responsive.spec.ts`](../../tests/e2e/responsive.spec.ts) · [Index des exigences](README.md)
