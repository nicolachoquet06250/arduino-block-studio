---
id: "SPEC-72"
titre: "Atelier immersif ArduinoBlock Studio avec Meta IWSDK"
type: "specification"
statut: "prototype"
mise_a_jour: "2026-12-23"
---

# Atelier immersif ArduinoBlock Studio avec Meta IWSDK

## Contexte

L'application 2D de référence repose sur Nuxt 4, Vue 3 et Pinia. La version immersive conserve le modèle `Block`, la bibliothèque locale `StudioProject`, les règles de câblage et le générateur C++ grâce à la réutilisation de services existants.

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

### Atelier 3D et locomotion assise (phase 1)

Le passage d'un projet dans le mode atelier charge `vr/public/models/Atelier_Electronique.fbx` via `FBXLoader`. Le modèle Blender exporté en centimètres est réduit à l'échelle des mètres ; la chaise ergonomique indépendante est détachée comme rig mobile. Le plancher, les murs et le bureau constituent l'environnement statique de locomotion, avec des limites de déplacement spécifiques à la chaise.

L'utilisateur peut sélectionner la chaise à la manette ou par hand tracking pour s'asseoir. Assis, les déplacements classiques et les rotations au joystick sont suspendus : l'axe du **joystick droit** déplace la chaise avec l'origine WebXR, et une nouvelle impulsion **vers l'avant du joystick gauche** commande le lever. L'état de locomotion initial est restauré debout. Les mains restent suivies physiquement par le casque, sans dédoublement d'avatar ou de caméra.

Le modèle FBX d'origine est un prérequis strict des builds : `vr/scripts/check-workshop-fbx.mjs` refuse un modèle absent, invalide ou tronqué. La pièce et la chaise restent chargées pendant les changements de projet ; le bouton d'accueil les masque.

### Données et règles métier

Le stockage `localStorage` est réutilisé lorsque le client VR et l'éditeur 2D sont servis depuis la même origine. Les types de blocs, valeurs, contraintes et champs conservent leurs définitions dans `shared/data/blocks.ts` et `shared/types/blocks.ts`. Les projections spatiales n'altèrent pas les sources.

### Distribution VR et ancien assemblage GitHub Pages

Le [build Vite de la VR](../../vr/vite.config.ts) est indépendant de `npm run build` pour Nuxt. Le scénario ci-dessous décrit le [workflow statique](../../.github/workflows/coverage.yml). Le déploiement SaaS suit [ADR-0034](../adr/0034-deploiement-staging-tag-production-sans-tag.md) et ne garantit pas la disponibilité de cet assemblage.

Le build VR est produit séparément dans `dist-vr/` afin d'isoler ses dépendances IWSDK. Le pipeline rassemble la distribution principale `dist/` et les ressources VR à l'emplacement `dist/vr/` au sein d'un artefact GitHub Pages unifié. La configuration Vite VR utilise la base de production `/arduino-block-studio/vr/` et conserve une base relative en développement ; tous les fichiers référencés par l'index VR sont vérifiés avant publication.

Les routes cibles sont `/arduino-block-studio/` pour l'éditeur 2D et `/arduino-block-studio/vr/` pour la VR. Le bouton de retour mène à l'éditeur 2D sur la même origine afin que les projets du stockage local soient partagés.

L'assemblage est validé sur les PR sans publication. La publication sur `gh-pages` n'est possible que sur un **push sur `main`**, après succès du build 2D, du build VR, des E2E et de la vérification du site assemblé.

### Erreurs et cas limites

Les ajouts et changements refusés par le store affichent un message. L'absence d'accès au casque est contournée par l'émulation ou l'affichage navigateur. Les projets manquants n'activent pas la scène atelier.

## Contraintes et limites

Ce prototype ne propose pas encore de programmation par emboîtement gestuel complet, d'éditeur spatial des matrices, de compilation AVR native, de téléversement USB, d'import/export ou d'éditeur VR complet de toutes les fenêtres avancées. Le bouton de retour permet de rejoindre l'éditeur 2D ; la VR est testée via pipeline, mais la compatibilité physique Quest n'est pas encore certifiée.

La simulation reste pédagogique, sans exécution effective du firmware sur une carte réelle.

## Validation

Exécuter `npm run test:unit`, `npm run test:requirements:check`, `npm run agents:check`, `npm run vr:typecheck` et `npm run vr:build`. Le job `immersive-vr` contrôle aussi la présence du FBX, puis archive `dist-vr/` ; `assemble-site` vérifie l'artefact commun `dist/` + `dist/vr/` et `publish-build` déploie uniquement depuis `main` après tous les contrôles. Tests de déploiement : `tests/unit/vrDeployment.test.ts`.

## Références

[Guide VR](../../vr/README.md) · [Projection](../../vr/src/projection.ts) · [Scènes](../../vr/public/scenes/) · [Tests](../../tests/unit/vrProjection.test.ts) · [Meta IWSDK](https://developers.meta.com/vr/documentation/iwsdk/)
