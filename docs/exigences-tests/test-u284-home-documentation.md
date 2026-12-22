---
id: "TEST-U284"
titre: Exigence de test - COMP-HOME-02 prix recommande icones formats import attenuees exclues
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — COMP-HOME-02 prix recommande icones formats import attenuees exclues

## Contexte

Exigence associée au test de composants Vitest intitulé « COMP-HOME-02 prix recommande icones formats import attenuees exclues

## Objectifs

Vérifier automatiquement le comportement : COMP-HOME-02 prix recommande icones formats import attenuees exclues

## Description

### Exigence vérifiable

Le test **TEST-U284** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/homeDocsRedesign.test.ts`](../../tests/components/homeDocsRedesign.test.ts)
- Nom / identification : `COMP-HOME-02 prix recommande icones formats import attenuees exclues`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
const pricing = read('app/components/landing/PricingSection.vue')
expect(pricing).toContain('Le plus choisi')
expect(pricing).toContain('aria-label=".ino et .hex"')
expect(pricing).toContain('<use href="#tarifs-formats"')
expect(pricing).toMatch(/\.off \.fmtIcons\s*\{\s*opacity:\s*\.45/)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/homeDocsRedesign.test.ts` et contrôler le cas `COMP-HOME-02 prix recommande icones formats import attenuees exclues

## Références

[`tests/components/homeDocsRedesign.test.ts`](../../tests/components/homeDocsRedesign.test.ts) · [Index des exigences](README.md)
