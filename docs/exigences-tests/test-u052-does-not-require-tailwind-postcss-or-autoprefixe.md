---
id: "TEST-U052"
titre: "Exigence de test — does not require Tailwind, PostCSS or Autoprefixer in the app package"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — does not require Tailwind, PostCSS or Autoprefixer in the app package

## Contexte

Exigence associée au test de composants Vitest intitulé « does not require Tailwind, PostCSS or Autoprefixer in the app package ».

## Objectifs

Vérifier automatiquement le comportement : does not require Tailwind, PostCSS or Autoprefixer in the app package.

## Description

### Exigence vérifiable

Le test **TEST-U052** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/cssModules.test.ts`](../../tests/components/cssModules.test.ts)
- Nom / identification : `does not require Tailwind, PostCSS or Autoprefixer in the app package`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(pkg.dependencies[name]).toBeUndefined()
expect(pkg.devDependencies[name]).toBeUndefined()
expect(read('src/main.ts')).toContain('styles/global.css')
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/cssModules.test.ts` et contrôler le cas `does not require Tailwind, PostCSS or Autoprefixer in the app package`.

## Références

[`tests/components/cssModules.test.ts`](../../tests/components/cssModules.test.ts) · [Index des exigences](README.md)
