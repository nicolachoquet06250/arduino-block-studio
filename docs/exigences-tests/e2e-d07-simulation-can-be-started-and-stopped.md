---
id: "E2E-D07"
titre: "Exigence de test — simulation can be started and stopped"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — simulation can be started and stopped

## Contexte

Exigence associée au test E2E Playwright intitulé « simulation can be started and stopped ».

## Objectifs

Vérifier automatiquement le comportement : simulation can be started and stopped.

## Description

### Exigence vérifiable

Le test **E2E-D07** doit réussir dans son contexte d’exécution **desktop Chromium**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- Nom / identification : `simulation can be started and stopped`
- Classification : E2E Playwright
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
await expect(page.locator('#sim-status-text')).toHaveText('En cours')
await expect(page.locator('#sim-status-text')).toHaveText('Inactif')
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:e2e -- --grep "E2E-D07"`.

## Références

[`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts) · [Index des exigences](README.md)
