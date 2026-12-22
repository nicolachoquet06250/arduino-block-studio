---
id: "TEST-U318"
titre: Exigence de test - COMP-HOME2-08 comparatif mobile colonnes egales
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — COMP-HOME2-08 comparatif mobile colonnes egales

## Contexte

Exigence associée au test de composants Vitest intitulé « COMP-HOME2-08 comparatif mobile colonnes egales

## Objectifs

Vérifier automatiquement le comportement : COMP-HOME2-08 comparatif mobile colonnes egales

## Description

### Exigence vérifiable

Le test **TEST-U318** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/homePair.test.ts`](../../tests/components/homePair.test.ts)
- Nom / identification : `COMP-HOME2-08 comparatif mobile colonnes egales`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
expect(pricing).toMatch(/\.comparison tr\s*\{[^}]*grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/)
expect(pricing).toMatch(/\.comparison th:first-child\s*\{\s*grid-column:\s*1 \/ -1/)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/homePair.test.ts` et contrôler le cas `COMP-HOME2-08 comparatif mobile colonnes egales

## Références

[`tests/components/homePair.test.ts`](../../tests/components/homePair.test.ts) · [Index des exigences](README.md)
