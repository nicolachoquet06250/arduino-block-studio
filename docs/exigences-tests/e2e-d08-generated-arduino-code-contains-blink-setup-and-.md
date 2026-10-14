---
id: "E2E-D08"
titre: "Exigence de test — generated Arduino code contains Blink setup and loop"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — generated Arduino code contains Blink setup and loop

## Contexte

Exigence associée au test E2E Playwright intitulé « generated Arduino code contains Blink setup and loop ».

## Objectifs

Vérifier automatiquement le comportement : generated Arduino code contains Blink setup and loop.

## Description

### Exigence vérifiable

Le test **E2E-D08** doit réussir dans son contexte d’exécution **desktop Chromium**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts)
- Nom / identification : `generated Arduino code contains Blink setup and loop`
- Classification : E2E Playwright
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
await expect(page.locator('#code-output')).toContainText('void setup()')
await expect(page.locator('#code-output')).toContainText('digitalWrite(13, HIGH)')
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:e2e -- --grep "E2E-D08"`.

## Références

[`tests/e2e/desktop.spec.ts`](../../tests/e2e/desktop.spec.ts) · [Index des exigences](README.md)
