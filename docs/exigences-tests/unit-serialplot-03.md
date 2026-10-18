---
id: "UNIT-SERIALPLOT-03"
titre: "Exigence de test — construit plusieurs courbes avec échelle et fenêtre bornées"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-18"
---

# Exigence de test — construit plusieurs courbes avec échelle et fenêtre bornées

## Contexte

La télémétrie série USB réelle alimente les courbes sans modifier le simulateur.

## Objectifs

Vérifier : construit plusieurs courbes avec échelle et fenêtre bornées.

## Description

### Exigence vérifiable

**UNIT-SERIALPLOT-03** garantit le comportement du graphique série.

### Scénario de test

- Fichier de test : [`tests/unit/serialPlot.test.ts`](../../tests/unit/serialPlot.test.ts)
- Nom / identification : `construit plusieurs courbes avec échelle et fenêtre bornées`
- Préconditions : échantillons série et store initialisés.
- Résultat attendu : la fonctionnalité satisfait SPEC-59.

## Contraintes et limites

La liaison physique nécessite le support Web Serial du navigateur.

## Validation

`npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification](../specifications/59-graphiques-serie.md) · [Test](../../tests/unit/serialPlot.test.ts)
