---
id: "UNIT-VR-RETICLE-05"
titre: "Exigence de test — réduit le réticule sur la dalle et ne l’anime que sur un contrôle réel ou un champ focalisable"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-22"
---

# Exigence de test — réduit le réticule sur la dalle et ne l’anime que sur un contrôle réel ou un champ focalisable

## Contexte

Lorsque l’éditeur de blocs VR est visible sur la dalle incurvée du modèle FBX, le pointeur PC/tactile doit donner un retour précis sur les éléments actionnables sans gêner le FPS ni la navigation XR.

## Objectifs

Vérifier : réduit le réticule sur la dalle et ne l’anime que sur un contrôle réel ou un champ focalisable.

## Description

### Exigence vérifiable

**UNIT-VR-RETICLE-05** : Quand le raycast touche seulement la dalle, le réticule passe en mode compact inactif ; une zone réellement cliquable déclenche l'animation et un champ focusable reçoit une indication visuelle distincte. Hors dalle, l'état du réticule de scène reste inchangé.

### Scénario de test

- Fichier de test : [`tests/unit/vrReticle.test.ts`](../../tests/unit/vrReticle.test.ts)
- Nom / identification : `réduit le réticule sur la dalle et ne l’anime que sur un contrôle réel ou un champ focalisable`
- Préconditions : réticule navigateur et moteur de projection de la dalle configurés.
- Résultat attendu : Quand le raycast touche seulement la dalle, le réticule passe en mode compact inactif ; une zone réellement cliquable déclenche l'animation et un champ focusable reçoit une indication visuelle distincte. Hors dalle, l'état du réticule de scène reste inchangé.

## Contraintes et limites

Les tests valident les états et les points d’intégration statiques ; la précision en vraie géométrie 3D doit être contrôlée en navigateur et sur téléphone/tablette physique. Le réticule 2D ne doit jamais se superposer au casque XR natif.

## Validation

`npm run test:requirements:check`, `npm run test:unit` et pipeline GitHub Actions.

## Références

[Spécification](../specifications/vr-browser-reticle.md) · [Test](../../tests/unit/vrReticle.test.ts)
