---
id: "TEST-U291"
titre: Exigence de test - COMP-HOMEC-01 hero centre une colonne sans blob
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — COMP-HOMEC-01 hero centre une colonne sans blob

## Contexte

Exigence associée au test de composants Vitest intitulé « COMP-HOMEC-01 hero centre une colonne sans blob

## Objectifs

Vérifier automatiquement le comportement : COMP-HOMEC-01 hero centre une colonne sans blob

## Description

### Exigence vérifiable

Le test **TEST-U291** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/homeCentered.test.ts`](../../tests/components/homeCentered.test.ts)
- Nom / identification : `COMP-HOMEC-01 hero centre une colonne sans blob`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
const page = read('app/pages/index.vue')
expect(page).toMatch(/\.hero\s*\{[^}]*grid-template-columns: minmax\(0, 1fr\)[^}]*justify-items: center/)
expect(page).not.toContain('.hero::before')
expect(page).toMatch(/\.hero\s*\{[^}]*background: var\(--hero-surface\)/)
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/homeCentered.test.ts` et contrôler le cas `COMP-HOMEC-01 hero centre une colonne sans blob

## Références

[`tests/components/homeCentered.test.ts`](../../tests/components/homeCentered.test.ts) · [Index des exigences](README.md)
