---
id: "E2E-VR-BROWSER-01"
titre: "Exigence de test VR — permet la navigation réelle dans la scène VR publiée sur PC et mobile"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-21"
---

# Exigence de test VR — permet la navigation réelle dans la scène VR publiée sur PC et mobile

## Contexte

Les tests unitaires de la PR #80 réussissaient alors que la version GitHub Pages affichait encore le bouton XR et que les commandes navigateur ne fonctionnaient pas. La vérification doit porter sur le véritable build VR assemblé avec le site 2D.

## Objectifs

Vérifier en Chromium sur PC, tablette et mobile que les contrôles navigateur fonctionnent dans la scène WebGL réelle sans émulater une session de casque.

## Description

### Exigence vérifiable

**E2E-VR-BROWSER-01** : Sur PC et mobile, le bouton XR reste masqué, la scène s'affiche et les entrées souris/clavier ou glissement/joystick analogique diagonal modifient réellement la caméra et/ou la position du joueur.

### Scénario de test

- Fichier de test : [`tests/e2e/vr-browser-navigation.spec.ts`](../../tests/e2e/vr-browser-navigation.spec.ts)
- Nom / identification : `permet la navigation réelle dans la scène VR publiée sur PC et mobile`
- Préconditions : publication 2D + VR assemblée dans `dist/`, navigateurs Playwright simulant PC, tablette et mobile.
- Résultat attendu : le canvas est visible après chargement ; le pointeur se verrouille sur PC ; les événements de navigation confirment les changements de regard et de position sur PC et mobile, avec déplacement réel sur les deux axes et recentrage du joystick, et le bouton « Entrer en VR » n'apparaît pas.

## Contraintes et limites

Ce test vérifie un vrai navigateur Chromium et les contrôles intégrés, mais ne remplace pas une validation sur casque Meta Quest. Le glissement est synthétisé en événement tactile DOM pour éviter les différences entre pilotes tactiles de CI.

## Validation

`npm run test:requirements:check`, `npm run test:e2e`, `npm run vr:build` et GitHub Actions.

## Références

[Navigation navigateur](../../vr/src/browserNavigation.ts) · [Entrée VR](../../vr/index.html) · [Test E2E](../../tests/e2e/vr-browser-navigation.spec.ts)
