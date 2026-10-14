---
id: "E2E-D01"
titre: "Exigence de test — desktop preserves three visible original panels and hides drawer controls"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — desktop preserves three visible original panels and hides drawer controls

## Contexte

Exigence associée au test E2E Playwright intitulé « desktop preserves three visible original panels and hides drawer controls ».

## Objectifs

Vérifier automatiquement le comportement : desktop preserves three visible original panels and hides drawer controls.

## Description

### Exigence vérifiable

Le test **E2E-D01** doit réussir dans son contexte d’exécution **desktop Chromium**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- Nom / identification : `desktop preserves three visible original panels and hides drawer controls`
- Classification : E2E Playwright
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
await expect(page.locator('aside')).toHaveCount(2)
await expect(page.locator('aside').first()).toBeVisible()
await expect(page.locator('aside').last()).toBeVisible()
await expect(page.getByRole('button', { name:'Afficher la palette de blocs' })).toBeHidden()
await expect(page.locator('main')).toBeVisible()
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:e2e -- --grep "E2E-D01"`.

## Références

[`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts) · [Index des exigences](README.md)
