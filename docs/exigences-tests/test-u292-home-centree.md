---
id: "TEST-U292"
titre: Exigence de test - COMP-HOMEC-02 capture centree rotations conservees
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — COMP-HOMEC-02 capture centree rotations conservees

## Contexte

Exigence associée au test de composants Vitest intitulé « COMP-HOMEC-02 capture centree rotations conservees

## Objectifs

Vérifier automatiquement le comportement : COMP-HOMEC-02 capture centree rotations conservees

## Description

### Exigence vérifiable

Le test **TEST-U292** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/homeCentered.test.ts`](../../tests/components/homeCentered.test.ts)
- Nom / identification : `COMP-HOMEC-02 capture centree rotations conservees`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les vérifications observables du test associé comprennent :

```typescript
const page = read('app/pages/index.vue')
expect(page).toMatch(/\.heroVisual\s*\{[^}]*width: min\(100%, 1080px\)/)
expect(page).toContain('rotate(3deg)')
expect(page).toContain('rotate(-2.2deg)')
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/homeCentered.test.ts` et contrôler le cas `COMP-HOMEC-02 capture centree rotations conservees

## Références

[`tests/components/homeCentered.test.ts`](../../tests/components/homeCentered.test.ts) · [Index des exigences](README.md)
