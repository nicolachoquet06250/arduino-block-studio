---
id: "TEST-U044"
titre: "Exigence de test — preserves the semantic colors of all 11 block types"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — preserves the semantic colors of all 11 block types

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « preserves the semantic colors of all 11 block types ».

## Objectifs

Vérifier automatiquement le comportement : preserves the semantic colors of all 11 block types.

## Description

### Exigence vérifiable

Le test **TEST-U044** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components.test.ts`](../../tests/components.test.ts)
- Nom / identification : `preserves the semantic colors of all 11 block types`
- Classification : unitaire / intégration Vitest
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm test -- tests/components.test.ts` et contrôler le cas `preserves the semantic colors of all 11 block types`.

## Références

[`tests/components.test.ts`](../../tests/components.test.ts) · [Index des exigences](README.md)
