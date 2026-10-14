---
id: "TEST-U047"
titre: "Exigence de test — uses a shared semantic CSS Module for every Arduino block family"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — uses a shared semantic CSS Module for every Arduino block family

## Contexte

Exigence associée au test de composants Vitest intitulé « uses a shared semantic CSS Module for every Arduino block family ».

## Objectifs

Vérifier automatiquement le comportement : uses a shared semantic CSS Module for every Arduino block family.

## Description

### Exigence vérifiable

Le test **TEST-U047** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/cssModules.test.ts`](../../tests/components/cssModules.test.ts)
- Nom / identification : `uses a shared semantic CSS Module for every Arduino block family`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(colors).toContain(`.${name} { background-color: ${background}`)
expect(read(`src/components/${file}`)).toContain('blockColors[')
expect(selectorStart, `${component}: .${selector}`).toBeGreaterThan(-1)
expect(declarations).toContain(`gap: ${gap}px;`)
expect(start, `.${selector}`).toBeGreaterThan(-1)
expect(declarations, `.${selector}`).toContain('gap: 8px;')
expect(declarations, `.${selector}`).not.toContain('margin-inline-end:')
expect(start, `.${selector}`).toBeGreaterThan(-1)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/cssModules.test.ts` et contrôler le cas `uses a shared semantic CSS Module for every Arduino block family`.

## Références

[`tests/components/cssModules.test.ts`](../../tests/components/cssModules.test.ts) · [Index des exigences](README.md)
