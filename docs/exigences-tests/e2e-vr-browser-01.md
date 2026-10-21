---
id: "E2E-VR-BROWSER-01"
titre: "Exigence de test VR — charge la scène VR et affiche les contrôles adaptés sur PC, tablette et mobile"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-22"
---

# Exigence de test VR — charge la scène VR et affiche les contrôles adaptés sur PC, tablette et mobile

## Contexte

Les tests unitaires de la PR #80 réussissaient alors que la version GitHub Pages affichait encore le bouton XR et que les commandes navigateur ne fonctionnaient pas. La vérification doit porter sur le véritable build VR assemblé avec le site 2D.

## Objectifs

Vérifier en Chromium sur PC, tablette et mobile que le véritable build 2D + VR démarre et affiche les contrôles navigateur adaptés, sans proposer une session XR sur un appareil sans casque.

## Description

### Exigence vérifiable

**E2E-VR-BROWSER-01** : Sur PC, tablette et mobile, la scène WebGL s'affiche après chargement, le bouton XR est masqué, le réticule d’interaction est centré sans intercepter les clics, et les commandes tactiles (joystick analogique sans pavé directionnel) ne sont visibles que sur les profils tactiles.

### Scénario de test

- Fichier de test : [`tests/e2e/vr-browser-navigation.spec.ts`](../../tests/e2e/vr-browser-navigation.spec.ts)
- Nom / identification : `charge la scène VR et affiche les contrôles adaptés sur PC, tablette et mobile`
- Préconditions : publication 2D + VR assemblée dans `dist/`, navigateurs Playwright simulant PC, tablette et mobile.
- Résultat attendu : le canvas 3D et le chargement IWSDK sont validés ; le réticule cyan est visible au centre et ne reçoit pas les interactions ; sur tablette et mobile le joystick est visible sans D-pad ; sur PC les commandes tactiles sont cachées ; le bouton « Entrer en VR » n'apparaît pas.

## Contraintes et limites

Le pipeline lance ce test VR en priorité dans un processus Playwright dédié sur les trois profils avant les autres E2E ; le canvas unique est vérifié au moment où la scène devient visible, plutôt que sondé une seconde fois en fin de test après une éventuelle saturation WebGL. Le test E2E charge la vraie scène WebGL mais n'y injecte pas de gestes synthétiques : sur les runners CI, ces gestes peuvent bloquer le thread Chromium lorsque WebGL est rendu par logiciel. Les contrôles, la rotation caméra, le déplacement du rig IWSDK, le recentrage et l'identité du pointeur sont vérifiés à l'aide d'une horloge de frames déterministe dans tests/unit/vrBrowserNavigation.test.ts. Une validation sur appareils physiques reste nécessaire.

## Validation

`npm run test:requirements:check`, `npm run test:e2e`, `npm run vr:build` et GitHub Actions.

## Références

[Navigation navigateur](../../vr/src/browserNavigation.ts) · [Entrée VR](../../vr/index.html) · [Test E2E](../../tests/e2e/vr-browser-navigation.spec.ts)
