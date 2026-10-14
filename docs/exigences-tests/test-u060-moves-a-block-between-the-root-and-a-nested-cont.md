---
id: "TEST-U060"
titre: "Exigence de test — moves a block between the root and a nested container"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — moves a block between the root and a nested container

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « moves a block between the root and a nested container ».

## Objectifs

Vérifier automatiquement le comportement : moves a block between the root and a nested container.

## Description

### Exigence vérifiable

Le test **TEST-U060** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/workspace.test.ts`](../../tests/workspace.test.ts)
- Nom / identification : `moves a block between the root and a nested container`
- Classification : unitaire / intégration Vitest
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm test -- tests/workspace.test.ts` et contrôler le cas `moves a block between the root and a nested container`.

## Références

[`tests/workspace.test.ts`](../../tests/workspace.test.ts) · [Index des exigences](README.md)
