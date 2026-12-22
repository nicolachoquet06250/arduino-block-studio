---
id: "TEST-U319"
titre: Exigence de test - COMP-DASH3-01 paire dashboard desktop
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — COMP-DASH3-01 paire dashboard desktop

## Contexte

Exigence associée au test de composants Vitest intitulé « COMP-DASH3-01 paire dashboard desktop

## Objectifs

Vérifier automatiquement le comportement : COMP-DASH3-01 paire dashboard desktop

## Description

### Exigence vérifiable

Le test **TEST-U319** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/dashboardPair.test.ts`](../../tests/components/dashboardPair.test.ts)
- Nom / identification : `COMP-DASH3-01 paire dashboard desktop`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

La paire de référence doit être un fichier PNG dont les deux dimensions correspondent au montage validé.

```typescript
expect(pairSize('desktop')).toEqual([2904, 2478])
```

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/dashboardPair.test.ts` et contrôler le cas `COMP-DASH3-01 paire dashboard desktop

## Références

[`tests/components/dashboardPair.test.ts`](../../tests/components/dashboardPair.test.ts) · [Index des exigences](README.md)
