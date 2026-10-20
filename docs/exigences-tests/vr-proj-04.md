---
id: "VR-PROJ-04"
titre: "Exigence de test VR — formate les références complexes et les connecteurs sans modifier le modèle"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — formate les références complexes et les connecteurs sans modifier le modèle

## Contexte

La projection spatiale doit réutiliser les données Pinia sans altérer les invariants des blocs et du câblage.

## Objectifs

Vérifier : formate les références complexes et les connecteurs sans modifier le modèle.

## Description

### Exigence vérifiable

**VR-PROJ-04** valide la projection déterministe des données 2D vers une interface VR.

### Scénario de test

- Fichier de test : [`tests/unit/vrProjection.test.ts`](../../tests/unit/vrProjection.test.ts)
- Nom / identification : `formate les références complexes et les connecteurs sans modifier le modèle`
- Préconditions : les définitions de blocs Arduino sont disponibles.
- Résultat attendu : aucune altération des valeurs source et comportement vérifiable de la projection.

## Contraintes et limites

Ce test ne valide pas l'ergonomie du contrôleur XR ou les performances sur un casque physique.

## Validation

`npm run test:unit`, `npm run test:requirements:check` et `npm run test:coverage`.

## Références

[Spécification VR](../specifications/72-atelier-vr-iwsdk.md) · [Test](../../tests/unit/vrProjection.test.ts)
