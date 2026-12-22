---
id: "TEST-U273"
titre: "Exigence de test - COMP-BLOCS-A-03 distingue slots pointilles et champs pleins"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-12-22"
---

# Exigence de test — COMP-BLOCS-A-03 distingue slots pointilles et champs pleins

## Contexte

Exigence associée au test de composants Vitest intitulé « COMP-BLOCS-A-03 distingue slots pointilles et champs pleins ».

## Objectifs

Vérifier automatiquement le comportement : COMP-BLOCS-A-03 distingue slots pointilles et champs pleins.

## Description

### Exigence vérifiable

Le test **TEST-U273** doit réussir dans son contexte d’exécution **jsdom/Vitest**, sans avertissement de divergence fonctionnelle. Tout comportement modifié doit entraîner une mise à jour simultanée de ce document et du test.

### Implémentation du test

- Fichier de test : [`tests/components/blockRedesignA.test.ts`](../../tests/components/blockRedesignA.test.ts)
- Nom / identification : `COMP-BLOCS-A-03 distingue slots pointilles et champs pleins`
- Classification : test de composants (Vitest + Vue Test Utils)
- Préconditions : application fraîchement chargée ou environnement de test isolé
- Résultat attendu : les assertions du scénario associé sont toutes vérifiées.

### Assertions mesurables

Le test monte un bloc Si. Seules les entrées gauche et droite exposent les attributs de dépôt et la classe CSS de champ ouvert. Le sélecteur d’opérateur reste en dehors de ces cibles.

### Traçabilité

Ce document doit correspondre à **un seul cas de test** et demeurer rattaché à son fichier source. Les tests paramétrés sont déclinés par valeur.


## Contraintes et limites

Le test ne prouve que les règles exprimées par ses assertions ; aucune validation d’appareils physiques ou navigateurs non configurés n’est présumée.

## Validation

Exécuter `npm run test:components -- tests/components/blockRedesignA.test.ts` et contrôler le cas `COMP-BLOCS-A-03 distingue slots pointilles et champs pleins`.

## Références

[`tests/components/blockRedesignA.test.ts`](../../tests/components/blockRedesignA.test.ts) · [Index des exigences](README.md)
