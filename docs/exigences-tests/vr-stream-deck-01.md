---
id: "VR-STREAM-DECK-01"
titre: "Exigence de test VR — Stream Deck posé sur le bureau"
type: "specification"
statut: "en développement"
mise_a_jour: "2026-10-22"
---

# Exigence de test VR — Stream Deck posé sur le bureau

## Contexte

L'atelier WebXR doit afficher le fichier FBX du Stream Deck sur le bureau à gauche du clavier, indépendamment du modèle principal de la pièce.

## Objectifs

Charger l'assemblage 3D fourni sans importer le sol de studio, les éclairages et la caméra inclus dans le fichier de présentation. L'orienter légèrement vers le centre et laisser ses patins reposer sur le plateau.

## Description

### Exigence vérifiable

**VR-STREAM-DECK-01** vérifie le chemin du FBX, la conservation de l'assemblage, sa largeur cible de 24,6 cm, son positionnement à gauche et son inclinaison horizontale de 18°. Les dimensions sont normalisées en fonction du modèle chargé, quel que soit le facteur d'échelle contenu dans son FBX.

### Scénario de test

- Fichier de test : [`tests/unit/vrChairMotion.test.ts`](../../tests/unit/vrChairMotion.test.ts)
- Nom / identification : `place le Stream Deck réel à gauche du clavier et le pose sur le bureau`
- Préconditions : le code de chargement de l'atelier VR est disponible. Le binaire `Stream_Deck.fbx` peut être encore absent de la branche de préparation.
- Résultat attendu : la scène prévoit un placement sur le plateau à gauche du clavier, sans charger les éléments de studio ; quand le FBX est présent, il possède un en-tête binaire et un assemblage valide.

## Contraintes et limites

Le binaire doit être envoyé dans `vr/public/models/Stream_Deck.fbx` sur la branche de PR avant la validation finale. La PR ne doit pas être fusionnée si le fichier manque. Une vérification en navigateur ou casque reste nécessaire pour approuver la disposition visuelle réelle par rapport au clavier.

## Validation

`npm run test:unit`, `npm run test:requirements:check`, `npm run vr:typecheck`, `npm run vr:build` et vérification de la CI GitHub Actions.

## Références

[Placement et import FBX](../../vr/src/workshop/streamDeck.ts) · [Chargement atelier](../../vr/src/workshop/loadWorkshop.ts) · [Tests](../../tests/unit/vrChairMotion.test.ts)
