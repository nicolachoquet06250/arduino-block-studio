---
id: "SPEC-72"
titre: "Atelier immersif ArduinoBlock Studio avec Meta IWSDK"
type: "specification"
statut: "prototype"
mise_a_jour: "2026-10-20"
---

# Atelier immersif ArduinoBlock Studio avec Meta IWSDK

## Contexte

L'application 2D de référence repose sur Vue 3, Pinia et Vite 6. La version immersive conserve le modèle `Block`, la bibliothèque locale `StudioProject`, les règles de câblage et le générateur C++ grâce à la réutilisation de services existants. La branche de développement n'est pas fusionnée sur `main`.

## Objectifs

Permettre la sélection des projets, l'affichage d'une carte Arduino 3D, l'édition visuelle de blocs et l'accès aux panneaux essentiels dans une session WebXR Meta Quest.

## Description

### Comportement

1. `vr/src/main.ts` charge `home.iwsdk.scene.json` et propose les projets de `useProjectsStore`.
2. La sélection d'un projet lance `world.loadLevel` avec `workshop.iwsdk.scene.json`, affiche une carte Arduino et les blocs issus de `useWorkspaceStore`.
3. La palette propose des types de blocs, en conservant les contraintes d'insertion et d'imbrication imposées par les méthodes du store.
4. Le panneau de propriétés permet l'ajustement des valeurs numériques et listes, avec clavier virtuel rudimentaire pour certains textes, sélection, suppression et réordonnancement des blocs par commandes ou geste de saisie.
5. Le panneau C++ appelle `generateArduinoCode` ; la simulation utilise `useSimulationClock` et `useSimulatorStore`.
6. Le câblage commun est édité par `useProjectsStore`, ses incohérences par `validateProjectWiring` ; l'historique et le débogueur proviennent des stores existants.
7. Les options permettent de renommer, créer, supprimer, importer et exporter des projets, d'activer les bibliothèques et d'exporter le C++ en .ino ; la simulation permet l'envoi de texte série.\n8. IWSDK gère les cibles `RayInteractable` et `PokeInteractable` pour souris, manettes et mains. L'environnement intègre des niveaux natifs.

### Données et règles métier

Le stockage `localStorage` est réutilisé lorsque le client VR et l'éditeur 2D sont servis depuis la même origine. Les types de blocs, valeurs, contraintes et champs conservent leurs définitions dans `src/data/blocks.ts` et `src/types/blocks.ts`. Les projections spatiales n'altèrent pas les sources.

### Erreurs et cas limites

Les ajouts et changements refusés par le store affichent un message. L'absence d'accès au casque est contournée par l'émulation ou l'affichage navigateur. Les projets manquants n'activent pas la scène atelier.

## Contraintes et limites

Ce prototype ne propose pas encore de programmation par emboîtement gestuel complet, d'éditeur spatial des matrices, de compilation AVR native, de téléversement USB, d'import/export ou d'éditeur VR complet de toutes les fenêtres avancées. Le bouton de retour permet de rejoindre l'éditeur 2D ; la VR est testée via pipeline, mais la compatibilité physique Quest n'est pas encore certifiée.

La simulation reste pédagogique, sans exécution effective du firmware sur une carte réelle.

## Validation

Exécuter `npm run test:unit`, `npm run test:requirements:check`, `npm run agents:check`, `npm run vr:typecheck` et `npm run vr:build`. Le job `immersive-vr` archive `dist-vr/` depuis la PR, sans publier.

## Références

[Guide VR](../../vr/README.md) · [Projection](../../vr/src/projection.ts) · [Scènes](../../vr/public/scenes/) · [Tests](../../tests/unit/vrProjection.test.ts) · [Meta IWSDK](https://developers.meta.com/vr/documentation/iwsdk/)
