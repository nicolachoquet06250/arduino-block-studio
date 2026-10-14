---
id: "TEST-U042"
titre: "Exigence de test — toggles independent LED matrix pixels"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — toggles independent LED matrix pixels

## Contexte

Exigence associée au test de composants Vitest intitulé « toggles independent LED matrix pixels ».

## Objectifs

Vérifier automatiquement le comportement : toggles independent LED matrix pixels.

## Description

### Exigence vérifiable

Le test **TEST-U042** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/components.test.ts`](../../tests/components/components.test.ts)
- Nom / identification : `toggles independent LED matrix pixels`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(emissions?.[0]?.[0]).toHaveProperty('0', 1)
expect(grid[0]).toBe(0)
expect(wrapper.find('[role="dialog"]').exists()).toBe(true)
expect(wrapper.find(`[data-palette-key="${key}"]`).attributes('data-color')).toBe(color)
expect(wrapper.find(`[data-block-id="${id}"]`).attributes('data-color')).toBe(color)
expect(wrapper.findAll('aside')).toHaveLength(2)
expect(wrapper.find('#workspace').exists()).toBe(true)
expect(wrapper.find('#workspace-blocks').exists()).toBe(true)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/components.test.ts` et contrôler le cas `toggles independent LED matrix pixels`.

## Références

[`tests/components/components.test.ts`](../../tests/components/components.test.ts) · [Index des exigences](README.md)
