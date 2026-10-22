---
id: "VR-DECK-UI-03"
titre: "Exigence de test — réutilise le raycast du curseur central et les commandes réelles sur PC mobile et XR"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-22"
---

# Exigence de test — réutilise le raycast du curseur central et les commandes réelles sur PC mobile et XR

## Contexte

Le Stream Deck 3D repose sur le bureau de l'atelier et dispose d'une dalle tactile recouverte par une texture dessinée côté navigateur.

## Objectifs

Les touches déclenchent les stores et le moteur d'exécution existants à travers une texture canvas UV; les interactions ne perturbent pas la navigation.

## Description

### Exigence vérifiable

**VR-DECK-UI-03** : Des handlers pointeur et manettes XR ciblent le mesh écran ; l'intégration PC/mobile privilégie cet écran et fournit l'état de hover au réticule.

### Scénario de test

- Fichier de test : [`tests/unit/vrStreamDeckScreen.test.ts`](../../tests/unit/vrStreamDeckScreen.test.ts)
- Nom / identification : `réutilise le raycast du curseur central et les commandes réelles sur PC mobile et XR`
- Préconditions : la vue Stream Deck `main` et les modules WebXR sont présents dans le dépôt.
- Résultat attendu : Des handlers pointeur et manettes XR ciblent le mesh écran ; l'intégration PC/mobile privilégie cet écran et fournit l'état de hover au réticule.

## Contraintes et limites

Les vérifications automatiques ne remplacent pas une comparaison visuelle sur le modèle FBX réel et un essai sur matériel Meta Quest.

## Validation

`npm run vr:build et GitHub Actions`, `npm run test:requirements:check` et le workflow GitHub Actions.

## Références

[Texture et interactions](../../vr/src/workshop/streamDeckScreen.ts) · [Hitboxes](../../vr/src/workshop/streamDeckScreenLayout.ts) · [Tests](../../tests/unit/vrStreamDeckScreen.test.ts)
