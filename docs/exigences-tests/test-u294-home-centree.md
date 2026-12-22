---
id: "TEST-U294"
titre: Exigence de test - COMP-HOMEC-04 faq liste conteneur unique
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — COMP-HOMEC-04 faq liste conteneur unique

## Contexte

Exigence associée au test de composants Vitest intitulé « COMP-HOMEC-04 faq liste conteneur unique

## Objectifs

Vérifier automatiquement le comportement : COMP-HOMEC-04 faq liste conteneur unique

## Description

### Exigence vérifiable

Le test **TEST-U294** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/homeCentered.test.ts`](../../tests/components/homeCentered.test.ts)
- Nom / identification : `COMP-HOMEC-04 faq liste conteneur unique`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
const pricing = read('app/components/landing/PricingSection.vue')
expect(pricing).toMatch(/\$style\.details[\s\S]*<table[\s\S]*<\/table>[\s\S]*\$style\.faqTitle[\s\S]*<details v-for=/)
expect(pricing).not.toMatch(/\.faq details\s*\{[^}]*border-radius/)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/homeCentered.test.ts` et contrôler le cas `COMP-HOMEC-04 faq liste conteneur unique

## Références

[`tests/components/homeCentered.test.ts`](../../tests/components/homeCentered.test.ts) · [Index des exigences](README.md)
