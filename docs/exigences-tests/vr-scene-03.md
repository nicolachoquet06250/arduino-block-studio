---
id: "VR-SCENE-03"
titre: "Exigence de test — le manifeste démarre dans une scène présente sur disque"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test — le manifeste démarre dans une scène présente sur disque

## Contexte

Une scène native dépourvue des propriétés `version`, `units` et `resources` échoue lors de l’import IWSDK et empêche l’accès à l’application VR.

## Objectifs

Prévenir une régression du chargement des scènes Meta IWSDK.

## Description

### Exigence vérifiable

**VR-SCENE-03** : Le manifeste IWSDK pointe vers la scène d’atelier réellement présente dans public/scenes.

### Scénario de test

- Fichier de test : [`tests/unit/vrScenes.test.ts`](../../tests/unit/vrScenes.test.ts)
- Nom / identification : `le manifeste démarre dans une scène présente sur disque`
- Préconditions : les documents `vr/public/scenes/*.iwsdk.scene.json` sont accessibles.
- Résultat attendu : les documents disposent du format natif IWSDK v1 et le projet démarre dans la scène d’atelier native et l’accueil reste accessible depuis le menu.

## Contraintes et limites

Cette vérification structurelle ne remplace pas un test immersif avec le runtime IWSDK ou un casque Meta Quest.

## Validation

`npm run test:requirements:check`, `npm run test:unit` et `npm run vr:build`.

## Références

[Spécification VR](../specifications/72-atelier-vr-iwsdk.md) · [Test](../../tests/unit/vrScenes.test.ts)
