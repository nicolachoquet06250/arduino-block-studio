---
id: "VR-WALL-01"
titre: "Exigence de test VR — masque uniquement le mur avant de prévisualisation qui traverse la pièce"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — masque uniquement le mur avant de prévisualisation qui traverse la pièce

## Contexte

L'asset Blender `Atelier_Electronique.fbx` contient un objet « Mur avant | masque pour la vue ouverte », initialement destiné à masquer la face ouverte lors du rendu de prévisualisation. Situé au centre du modèle, il traverse visuellement la pièce et obstrue le bureau, même après suppression des murs de collision artificiels. Le nouveau FBX peut désormais contenir un véritable mur de fermeture extérieur, qui doit rester visible et collidable.

## Objectifs

Supprimer le panneau gris central du **rendu VR** et des **collisions**, sans modifier les autres murs (notamment le véritable mur avant de fermeture), les portes, le mobilier, le sol ou la chaise.

## Description

### Exigence vérifiable

**VR-WALL-01** : identifier par son nom explicite le mur de prévisualisation « Mur avant | masque pour la vue ouverte », y compris sa forme normalisée par FBXLoader. Masquer son maillage et ses éventuels enfants et les exclure de `LocomotionEnvironment`. Conserver tous les autres murs architecturaux du FBX.

### Scénario de test

- Fichier de test : [`tests/unit/vrChairMotion.test.ts`](../../tests/unit/vrChairMotion.test.ts)
- Nom / identification : `masque uniquement le mur avant de prévisualisation qui traverse la pièce`
- Préconditions : le chargement FBX et la reconnaissance des murs sont disponibles.
- Résultat attendu : le mur de prévisualisation est reconnu et masqué, le véritable mur extérieur reste visible et sélectionnable pour les collisions ; aucun volume de collision artificiel n'est réintroduit.

## Contraintes et limites

Le filtrage est effectué au chargement de la scène, **sans réécrire le FBX source**. Un contrôle visuel en navigateur WebXR et en casque Meta Quest reste nécessaire pour confirmer la disparition du panneau central.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et GitHub Actions.

## Références

[Code de chargement](../../vr/src/workshop/loadWorkshop.ts) · [Sélection des murs](../../vr/src/workshop/walls.ts) · [Tests de régression](../../tests/unit/vrChairMotion.test.ts)
