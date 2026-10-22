---
id: "GUIDE-VR-CHAIR-FBX"
titre: "Atelier 3D FBX et chaise roulante en VR"
type: "guide"
statut: "en développement"
mise_a_jour: "2026-10-22"
---

# Atelier 3D et chaise à roulettes

## Contexte

Le projet utilise le FBX fourni par l'utilisateur pour remplacer l'atelier artificiel par son environnement Blender.

## Objectifs

Utiliser la salle 3D fournie, permettre de s'asseoir dans la chaise indépendante, puis de la déplacer avec le joueur.

## Description

L'atelier charge `vr/public/models/Atelier_Electronique.fbx` en mètres (facteur 0,01 pour l'export Blender en centimètres). La chaise est isolée afin de pouvoir être animée sans déplacer la pièce. En casque VR, le joystick droit commande le déplacement de la chaise et une nouvelle impulsion du joystick gauche vers l'avant permet de se lever. **Sur PC, les contrôles ZQSD/WASD/flèches et la souris restent identiques au mode debout ; sur mobile, le joystick tactile et le glissement pour regarder restent également identiques.** La chaise 3D et le joueur se déplacent ensemble via le rig IWSDK ; la hauteur du regard reste abaissée tant que le joueur est assis, et les collisions utilisent l'encombrement réel de la chaise plutôt que celui du joueur debout. Le contrôleur gère le retour aux commandes de locomotion habituelles. Un bouton accessible au rayon ou au toucher permet aussi de s'asseoir ou de se lever avec le hand tracking.

## Stream Deck sur le bureau

Le modèle de l'accessoire est chargé séparément depuis `vr/public/models/Stream_Deck.fbx`, au même emplacement que `Atelier_Electronique.fbx`. Seul le groupe `Stream Deck | assemblage` est conservé : le grand sol de studio, les éclairages et la caméra du fichier ne sont pas ajoutés à la pièce. L'assemblage est normalisé à **24,6 cm de largeur** et orienté de **18° vers l'intérieur**. Sa position est calculée à partir du clavier nommé dans le modèle principal : même alignement avant/arrière sur le plateau, à **5,5 cm du bord gauche du clavier** et avec **3,5 cm de marge** par rapport au bord du bureau. Si le clavier n'est pas identifiable par son nom FBX, un emplacement de repli est dérivé des dimensions du bureau. L'axe vertical se cale sur le sommet réel de l'enveloppe du bureau pour éviter que les patins flottent ou traversent le bois.

Si l'asset est absent, la scène continue de charger le reste de l'atelier et journalise un avertissement. Le fichier FBX est désormais présent dans le dépôt ; les tests vérifient son intégrité et l'alignement du dispositif.

## Contraintes et limites

Le fichier FBX d'origine doit être présent dans le dépôt avant le déploiement. Pour l'intégrer : utiliser GitHub sur la branche `feat/vr-fbx-workshop-chair`, naviguer dans `vr/public/models/` et y déposer le fichier **`Atelier_Electronique.fbx`** (7 965 628 octets ; SHA‑256 `1f55231b96a68aa75a0ec934c8881c008ad6fd65f648687851430fccf198827a`). Le contrôle `npm run vr:build` rejette l'absence ou la corruption du FBX pour éviter une mise en production d'un atelier vide. Les moteurs physiques ne doivent pas être confondus avec un moteur de collision des roues : les collisions chaise/bureau sont bornées par des limites spatiales dérivées du modèle. Les fonctionnalités de l'écran et du câblage 3D seront traitées dans des étapes ultérieures. Un casque Meta Quest est nécessaire pour valider le confort de l'assise.

## Validation

`npm run vr:typecheck`, `npm run vr:build`, `npm run test:unit`, `npm run test:requirements:check` et contrôle GitHub Actions jusqu'au succès.

## Références

[Chargement FBX](loadWorkshop.ts) · [Locomotion assise](chairSession.ts) · [Mouvements](chairMotion.ts) · [Tests](../../../tests/unit/vrChairMotion.test.ts)
