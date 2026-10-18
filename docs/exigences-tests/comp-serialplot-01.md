---
id: "COMP-SERIALPLOT-01"
titre: "Exigence de test — affiche les courbes reçues et la sélection des séries dans l’inspecteur"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — affiche les courbes reçues et la sélection des séries dans l’inspecteur

## Contexte

La télémétrie série USB réelle alimente les courbes sans modifier le simulateur.

## Objectifs

Vérifier : affiche les courbes reçues et la sélection des séries dans l’inspecteur.

## Description

### Exigence vérifiable

**COMP-SERIALPLOT-01** garantit le comportement du graphique série.

### Scénario de test

- Fichier de test : [`tests/components/serialPlot.test.ts`](../../tests/components/serialPlot.test.ts)
- Nom / identification : `affiche les courbes reçues et la sélection des séries dans l’inspecteur`
- Préconditions : échantillons série et store initialisés.
- Résultat attendu : la fonctionnalité satisfait SPEC-59.

## Contraintes et limites

La liaison physique nécessite le support Web Serial du navigateur.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/59-graphiques-serie.md) · [Test](../../tests/components/serialPlot.test.ts)
