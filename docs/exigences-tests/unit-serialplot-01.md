---
id: "UNIT-SERIALPLOT-01"
titre: "Exigence de test — extrait les données numériques nommées et délimitées de la liaison série"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — extrait les données numériques nommées et délimitées de la liaison série

## Contexte

La télémétrie série USB réelle alimente les courbes sans modifier le simulateur.

## Objectifs

Vérifier : extrait les données numériques nommées et délimitées de la liaison série.

## Description

### Exigence vérifiable

**UNIT-SERIALPLOT-01** garantit le comportement du graphique série.

### Scénario de test

- Fichier de test : [`tests/unit/serialPlot.test.ts`](../../tests/unit/serialPlot.test.ts)
- Nom / identification : `extrait les données numériques nommées et délimitées de la liaison série`
- Préconditions : échantillons série et store initialisés.
- Résultat attendu : la fonctionnalité satisfait SPEC-59.

## Contraintes et limites

La liaison physique nécessite le support Web Serial du navigateur.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/59-graphiques-serie.md) · [Test](../../tests/unit/serialPlot.test.ts)
