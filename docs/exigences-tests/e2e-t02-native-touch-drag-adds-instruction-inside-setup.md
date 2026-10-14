---
id: "E2E-T02"
titre: "Exigence de test — native touch-drag adds instruction inside setup"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — native touch-drag adds instruction inside setup

## Contexte

Exigence associée au test E2E Playwright intitulé « native touch-drag adds instruction inside setup ».

## Objectifs

Vérifier automatiquement le comportement : native touch-drag adds instruction inside setup.

## Description

### Exigence vérifiable

Le test **E2E-T02** doit réussir dans son contexte d’exécution **mobile et tablette Chromium avec émulation tactile**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/e2e/touch.spec.ts`](../../tests/e2e/touch.spec.ts)
- Nom / identification : `native touch-drag adds instruction inside setup`
- Classification : E2E Playwright
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
await expect(page.locator('[data-drop-inside] > [data-block-id]')).toHaveCount(1)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:e2e -- --grep "E2E-T02"`.

## Références

[`tests/e2e/touch.spec.ts`](../../tests/e2e/touch.spec.ts) · [Index des exigences](README.md)
