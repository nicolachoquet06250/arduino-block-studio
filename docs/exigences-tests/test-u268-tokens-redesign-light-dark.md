---
id: "TEST-U268"
titre: "Exigence de test — COMP-REDESIGN-01: definit les tokens Figma en light et en dark"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — COMP-REDESIGN-01: definit les tokens Figma en light et en dark

## Contexte

Exigence associée au test de composants Vitest intitulé « COMP-REDESIGN-01: definit les tokens Figma en light et en dark ».

## Objectifs

Vérifier automatiquement le comportement : COMP-REDESIGN-01: definit les tokens Figma en light et en dark.

## Description

### Exigence vérifiable

Le test **TEST-U268** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/redesignTokens.test.ts`](../../tests/components/redesignTokens.test.ts)
- Nom / identification : `COMP-REDESIGN-01: definit les tokens Figma en light et en dark`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Les surfaces sombres utilisent `#141e33` sur un fond `#0a0f1e`. Les couleurs s’appliquent aussi aux éléments téléportés sous `body`.

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/redesignTokens.test.ts` et contrôler le cas `COMP-REDESIGN-01: definit les tokens Figma en light et en dark`.

## Références

[`tests/components/redesignTokens.test.ts`](../../tests/components/redesignTokens.test.ts) · [Index des exigences](README.md)
