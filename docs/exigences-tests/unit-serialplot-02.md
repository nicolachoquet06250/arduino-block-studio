---
id: "UNIT-SERIALPLOT-02"
titre: "Exigence de test — ignore les messages non numériques et les commandes envoyées"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — ignore les messages non numériques et les commandes envoyées

## Contexte

La télémétrie série USB réelle alimente les courbes sans modifier le simulateur.

## Objectifs

Vérifier : ignore les messages non numériques et les commandes envoyées.

## Description

### Exigence vérifiable

**UNIT-SERIALPLOT-02** garantit le comportement du graphique série.

### Scénario de test

- Fichier de test : [`tests/unit/serialPlot.test.ts`](../../tests/unit/serialPlot.test.ts)
- Nom / identification : `ignore les messages non numériques et les commandes envoyées`
- Préconditions : échantillons série et store initialisés.
- Résultat attendu : la fonctionnalité satisfait SPEC-59.

## Contraintes et limites

La liaison physique nécessite le support Web Serial du navigateur.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/59-graphiques-serie.md) · [Test](../../tests/unit/serialPlot.test.ts)
