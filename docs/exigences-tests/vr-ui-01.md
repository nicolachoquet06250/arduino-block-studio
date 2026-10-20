---
id: "VR-UI-01"
titre: "Exigence de test VR — conserve le ratio physique des textes sur des panneaux très larges"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — conserve le ratio physique des textes sur des panneaux très larges

## Contexte

L'interface immersive d'ArduinoBlock Studio affichait des polices horizontalement étirées à cause d'une texture canvas de proportion fixe, ainsi que des panneaux trop grands et trop éloignés.

## Objectifs

Le canvas suit la proportion géométrique du texte affiché en 3D et sa résolution suit la taille réelle en mètres.

## Description

### Exigence vérifiable

**VR-UI-01** garantit un affichage VR lisible et proportionnel sur les deux scènes.

### Scénario de test

- Fichier de test : [`tests/unit/vrSpatialUI.test.ts`](../../tests/unit/vrSpatialUI.test.ts)
- Nom / identification : `conserve le ratio physique des textes sur des panneaux très larges`
- Préconditions : les métriques de texte et les transformations de layout spatial sont disponibles.
- Résultat attendu : Le canvas suit la proportion géométrique du texte affiché en 3D et sa résolution suit la taille réelle en mètres.

## Contraintes et limites

Les contrôles mathématiques ne remplacent pas une revue visuelle dans l'émulateur Meta Quest et un essai de confort sur casque physique.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck` et `npm run vr:build`.

## Références

[Spécification VR](../specifications/72-atelier-vr-iwsdk.md) · [Test](../../tests/unit/vrSpatialUI.test.ts) · [Métriques du texte](../../vr/src/textMetrics.ts) · [Layout spatial](../../vr/src/spatialLayout.ts)
