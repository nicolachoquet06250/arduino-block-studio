---
id: "VR-DECK-UI-01"
titre: "Exigence de test — convertit les UV du Stream Deck en pixels sans inversion horizontale"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-22"
---

# Exigence de test — convertit les UV du Stream Deck en pixels sans inversion horizontale

## Contexte

Le Stream Deck 3D repose sur le bureau de l'atelier et dispose d'une dalle tactile recouverte par une texture dessinée côté navigateur.

## Objectifs

Les coordonnées UV du panneau sont projetées dans le même repère que le canvas, avec inversion de Y et bornage.

## Description

### Exigence vérifiable

**VR-DECK-UI-01** : Les coins UV correspondent aux coins du canvas et les valeurs hors bornes restent bornées.

### Scénario de test

- Fichier de test : [`tests/unit/vrStreamDeckScreen.test.ts`](../../tests/unit/vrStreamDeckScreen.test.ts)
- Nom / identification : `convertit les UV du Stream Deck en pixels sans inversion horizontale`
- Préconditions : la vue Stream Deck `main` et les modules WebXR sont présents dans le dépôt.
- Résultat attendu : Les coins UV correspondent aux coins du canvas et les valeurs hors bornes restent bornées.

## Contraintes et limites

Les vérifications automatiques ne remplacent pas une comparaison visuelle sur le modèle FBX réel et un essai sur matériel Meta Quest.

## Validation

`npm run test:unit`, `npm run test:requirements:check` et le workflow GitHub Actions.

## Références

[Texture et interactions](../../vr/src/workshop/streamDeckScreen.ts) · [Hitboxes](../../vr/src/workshop/streamDeckScreenLayout.ts) · [Tests](../../tests/unit/vrStreamDeckScreen.test.ts)
