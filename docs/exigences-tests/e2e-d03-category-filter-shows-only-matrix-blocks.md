---
id: "E2E-D03"
titre: "Exigence de test — category filter shows only matrix blocks"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — category filter shows only matrix blocks

## Contexte

Exigence associée au test E2E Playwright intitulé « category filter shows only matrix blocks ».

## Objectifs

Vérifier automatiquement le comportement : category filter shows only matrix blocks.

## Description

En recherche sur ordinateur, la palette de 340 × 487 px commence à 32 px du bord gauche. Le programme et les bibliothèques restent visibles. Une tentative de retour hors fonction signale le contexte requis. Effacer la recherche rend le focus au champ. Le filtre Servo réduit la liste à une bibliothèque. Échap revient à la commande de palette.

### Exigence vérifiable

Le test **E2E-D03** doit réussir dans son contexte d’exécution **desktop Chromium**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- Nom / identification : `category filter shows only matrix blocks`
- Classification : E2E Playwright
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
await expect(paletteBlock(page, 'matrix_custom')).toBeVisible()
await expect(paletteBlock(page, 'delay')).toHaveCount(0)
await expect(paletteBlock(page, 'delay')).toBeVisible()
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:e2e -- --grep "E2E-D03"`.

## Références

[`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts) · [Index des exigences](README.md)
