---
id: "VR-DECK-UI-02"
titre: "Exigence de test — présente la vue principale en deux lignes et des zones cliquables fidèles"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-22"
---

# Exigence de test — présente la vue principale en deux lignes et des zones cliquables fidèles

## Contexte

Le Stream Deck 3D repose sur le bureau de l'atelier et dispose d'une dalle tactile recouverte par une texture dessinée côté navigateur.

## Objectifs

Les cinq commandes ont la disposition et les libellés de la maquette, avec des hitboxes sans chevauchement.

## Description

### Exigence vérifiable

**VR-DECK-UI-02** : Undo et Redo restent des pictogrammes, Simuler est en première ligne, Pas à pas et Debug sur la seconde. Les espaces entre touches ne déclenchent rien.

### Scénario de test

- Fichier de test : [`tests/unit/vrStreamDeckScreen.test.ts`](../../tests/unit/vrStreamDeckScreen.test.ts)
- Nom / identification : `présente la vue principale en deux lignes et des zones cliquables fidèles`
- Préconditions : la vue Stream Deck `main` et les modules WebXR sont présents dans le dépôt.
- Résultat attendu : Undo et Redo restent des pictogrammes, Simuler est en première ligne, Pas à pas et Debug sur la seconde. Les espaces entre touches ne déclenchent rien.

## Contraintes et limites

Les vérifications automatiques ne remplacent pas une comparaison visuelle sur le modèle FBX réel et un essai sur matériel Meta Quest.

## Validation

`npm run test:unit`, `npm run test:requirements:check` et le workflow GitHub Actions.

## Références

[Texture et interactions](../../vr/src/workshop/streamDeckScreen.ts) · [Hitboxes](../../vr/src/workshop/streamDeckScreenLayout.ts) · [Tests](../../tests/unit/vrStreamDeckScreen.test.ts)
