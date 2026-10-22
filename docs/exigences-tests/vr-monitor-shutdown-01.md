---
id: "VR-MONITOR-SHUTDOWN-01"
titre: "Exigence VR — extinction cathodique du moniteur sur PC et Quest"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-22"
---

# Exigence de test — Extinction cathodique du moniteur sur PC et Quest

## Contexte

L'éditeur de blocs s'affiche sur la dalle noire incurvée du modèle FBX de l'atelier. Une désactivation instantanée rendait la disparition de l'écran abrupte. L'effet est inspiré d'une extinction de téléviseur cathodique.

## Objectifs

Jouer à chaque clic sur **« Masquer les blocs »** une animation de l'image sur la dalle 3D physique, identique dans un navigateur PC et en réalité virtuelle Meta Quest. Ne pas modifier le Pointer Lock PC, les gestes tactiles ni les commandes WebXR.

## Description

### Exigence vérifiable

**VR-MONITOR-SHUTDOWN-01** : pendant environ 380 ms, le fragment shader réduit verticalement l'image de l'éditeur, produit un trait bleu-blanc central qui se referme horizontalement, puis affiche du noir. À la fin, le matériau noir d'origine du FBX est restauré. L'effet utilise l'UV et le matériau du mesh existant, sans plan superposé ni interface HTML.

La progression de l'uniform GPU `uCrtShutdown` est calculée avec la même horloge `performance.now()`. Elle est actualisée depuis la boucle d'animation navigateur sur PC et depuis la boucle `onXRFrame` du renderer immersif sur Meta Quest. Une nouvelle ouverture, un changement de scène ou la destruction de l'éditeur annule la transition en cours sans laisser de callback actif.

### Scénario de test

- Fichier de test : [`tests/unit/vrMonitorShutdown.test.ts`](../../tests/unit/vrMonitorShutdown.test.ts)
- Nom / identification : `éteint le moniteur sur PC et Quest via le même shader et restaure le verre noir`
- Préconditions : dalle incurvée FBX et système de rendu IWSDK chargés.
- Résultat attendu : timeline bornée, phases GLSL présentes, uniforme partagé, avancement navigateur + WebXR, action « Masquer les blocs » reliée à la transition et restauration du matériau FBX.

## Contraintes et limites

La CI peut vérifier le comportement déterministe de la timeline, la compilation des modules et les intégrations ; la fidélité visuelle au clip de référence doit être appréciée sur un écran PC et un casque Meta Quest réel. Les navigateurs avec préférence de réduction des animations n'ont pas de traitement spécifique pour cette extinction du moniteur virtuel.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et GitHub Actions.

## Références

[Shader et timeline](../../vr/src/monitorShutdown.ts) · [Éditeur VR](../../vr/src/monitorEditor.ts) · [Déclenchement](../../vr/src/main.ts) · [Tests](../../tests/unit/vrMonitorShutdown.test.ts)
