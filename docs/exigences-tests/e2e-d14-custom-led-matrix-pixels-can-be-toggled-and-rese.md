---
id: "E2E-D14"
titre: "Exigence de test — custom LED matrix pixels can be toggled and reset"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — custom LED matrix pixels can be toggled and reset

## Contexte

Exigence associée au test E2E Playwright intitulé « custom LED matrix pixels can be toggled and reset ».

## Objectifs

Vérifier automatiquement le comportement : custom LED matrix pixels can be toggled and reset.

## Description

### Exigence vérifiable

Le test **E2E-D14** doit réussir dans son contexte d’exécution **desktop Chromium**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- Nom / identification : `custom LED matrix pixels can be toggled and reset`
- Classification : E2E Playwright
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
await expect(pixel).toHaveAttribute('aria-pressed', 'true')
await expect(pixel).toHaveAttribute('aria-pressed', 'false')
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:e2e -- --grep "E2E-D14"`.

## Références

[`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts) · [Index des exigences](README.md)
