---
id: "TEST-U045"
titre: "Exigence de test — keeps the original workspace structure with CSS Modules"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-23"
---

# Exigence de test — keeps the original workspace structure with CSS Modules

## Contexte

Exigence associée au test de composants Vitest intitulé « keeps the original workspace structure with CSS Modules ».

## Objectifs

Vérifier automatiquement le comportement : keeps the original workspace structure with CSS Modules.

## Description

### Exigence vérifiable

Le test **TEST-U045** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/components.test.ts`](../../tests/components/components.test.ts)
- Nom / identification : `keeps the original workspace structure with CSS Modules`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : le mode Blocs monte la palette et le panneau de simulation. Le catalogue de câblage reste démonté.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(wrapper.findAll('aside')).toHaveLength(2)
expect(wrapper.find('#workspace').exists()).toBe(true)
expect(wrapper.find('#workspace-blocks').exists()).toBe(true)
expect(wrapper.find('main > div').exists()).toBe(true)
expect(wrapper.find('[data-block-id="d1"]').attributes('data-color')).toBe('io')
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/components.test.ts` et contrôler le cas `keeps the original workspace structure with CSS Modules`.

## Références

[`tests/components/components.test.ts`](../../tests/components/components.test.ts) · [Index des exigences](README.md)
