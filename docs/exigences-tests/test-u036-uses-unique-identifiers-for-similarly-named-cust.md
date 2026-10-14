---
id: "TEST-U036"
titre: "Exigence de test — uses unique identifiers for similarly named custom matrix blocks"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-14"
---

# Exigence de test — uses unique identifiers for similarly named custom matrix blocks

## Contexte

Exigence associée au test unitaire / intégration Vitest intitulé « uses unique identifiers for similarly named custom matrix blocks ».

## Objectifs

Vérifier automatiquement le comportement : uses unique identifiers for similarly named custom matrix blocks.

## Description

### Exigence vérifiable

Le test **TEST-U036** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/arduinoCode.test.ts`](../../tests/arduinoCode.test.ts)
- Nom / identification : `uses unique identifiers for similarly named custom matrix blocks`
- Classification : unitaire / intégration Vitest
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm test -- tests/arduinoCode.test.ts` et contrôler le cas `uses unique identifiers for similarly named custom matrix blocks`.

## Références

[`tests/arduinoCode.test.ts`](../../tests/arduinoCode.test.ts) · [Index des exigences](README.md)
