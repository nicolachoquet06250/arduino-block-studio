---
id: "TEST-U293"
titre: Exigence de test - COMP-HOMEC-03 prix centrés, période active sombre et libellés des offres visibles
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — COMP-HOMEC-03 prix centrés, période active sombre et libellés des offres visibles

## Contexte

Exigence associée au test de composants Vitest intitulé « COMP-HOMEC-03 prix centrés, période active sombre et libellés des offres visibles

## Objectifs

Vérifier automatiquement le comportement : COMP-HOMEC-03 prix centrés, période active sombre et libellés des offres visibles

## Description

### Exigence vérifiable

Le test **TEST-U293** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/homeCentered.test.ts`](../../tests/components/homeCentered.test.ts)
- Nom / identification : `COMP-HOMEC-03 prix centrés, période active sombre et libellés des offres visibles`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
const pricing = read('app/components/landing/PricingSection.vue')
expect(pricing).toMatch(/\.title\s*\{[^}]*text-align:\s*center/)
expect(pricing).toMatch(/button\[aria-pressed="true"\]\s*\{[^}]*background:\s*light-dark\(var\(--abs-slate\), #0b1220\)/)
expect(pricing).toContain('$style.tag')
expect(pricing).not.toMatch(/\.tag\s*\{[^}]*display:\s*none/)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/homeCentered.test.ts` et contrôler le cas `COMP-HOMEC-03 prix centrés, période active sombre et libellés des offres visibles

## Références

[`tests/components/homeCentered.test.ts`](../../tests/components/homeCentered.test.ts) · [Index des exigences](README.md)
