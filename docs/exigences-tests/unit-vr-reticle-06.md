---
id: "UNIT-VR-RETICLE-06"
titre: "Exigence de test — suit souris et toucher sur les UV de l’écran sans toucher au réticule XR natif"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-22"
---

# Exigence de test — suit souris et toucher sur les UV de l’écran sans toucher au réticule XR natif

## Contexte

Lorsque l’éditeur de blocs VR est visible sur la dalle incurvée du modèle FBX, le pointeur PC/tactile doit donner un retour précis sur les éléments actionnables sans gêner le FPS ni la navigation XR.

## Objectifs

Vérifier : suit souris et toucher sur les UV de l’écran sans toucher au réticule XR natif.

## Description

### Exigence vérifiable

**UNIT-VR-RETICLE-06** : Le curseur PC non verrouillé et les interactions tactiles suivent les UV de l'écran incurvé, le réticule compact signale les zones interactives, le curseur natif n'est masqué que sur la dalle et la VR stéréoscopique conserve son comportement.

### Scénario de test

- Fichier de test : [`tests/unit/vrReticle.test.ts`](../../tests/unit/vrReticle.test.ts)
- Nom / identification : `suit souris et toucher sur les UV de l’écran sans toucher au réticule XR natif`
- Préconditions : réticule navigateur et moteur de projection de la dalle configurés.
- Résultat attendu : Le curseur PC non verrouillé et les interactions tactiles suivent les UV de l'écran incurvé, le réticule compact signale les zones interactives, le curseur natif n'est masqué que sur la dalle et la VR stéréoscopique conserve son comportement.

## Contraintes et limites

Les tests valident les états et les points d’intégration statiques ; la précision en vraie géométrie 3D doit être contrôlée en navigateur et sur téléphone/tablette physique. Le réticule 2D ne doit jamais se superposer au casque XR natif.

## Validation

`npm run test:requirements:check`, `npm run test:unit` et pipeline GitHub Actions.

## Références

[Spécification](../specifications/vr-browser-reticle.md) · [Test](../../tests/unit/vrReticle.test.ts)
