---
id: "VR-UI-03"
titre: "Exigence de test VR — rapproche les panneaux de la ligne de regard dans les deux scènes"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — rapproche les panneaux de la ligne de regard dans les deux scènes

## Contexte

L'interface immersive d'ArduinoBlock Studio affichait des polices horizontalement étirées à cause d'une texture canvas de proportion fixe, ainsi que des panneaux trop grands et trop éloignés.

## Objectifs

L'accueil et l'atelier occupent une distance confortable devant le joueur avec une largeur physique réduite et cohérente.

## Description

### Exigence vérifiable

**VR-UI-03** garantit un affichage VR lisible et proportionnel sur les deux scènes.

### Scénario de test

- Fichier de test : [`tests/unit/vrSpatialUI.test.ts`](../../tests/unit/vrSpatialUI.test.ts)
- Nom / identification : `rapproche les panneaux de la ligne de regard dans les deux scènes`
- Préconditions : les métriques de texte et les transformations de layout spatial sont disponibles.
- Résultat attendu : L'accueil et l'atelier occupent une distance confortable devant le joueur avec une largeur physique réduite et cohérente.

## Contraintes et limites

Les contrôles mathématiques ne remplacent pas une revue visuelle dans l'émulateur Meta Quest et un essai de confort sur casque physique.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck` et `npm run vr:build`.

## Références

[Spécification VR](../specifications/72-atelier-vr-iwsdk.md) · [Test](../../tests/unit/vrSpatialUI.test.ts) · [Métriques du texte](../../vr/src/textMetrics.ts) · [Layout spatial](../../vr/src/spatialLayout.ts)
