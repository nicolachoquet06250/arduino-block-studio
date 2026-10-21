---
id: "VR-RENDER-03"
titre: "Exigence de test VR — Résolution du framebuffer spécifique au casque"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-22"
---

# Exigence de test VR — Résolution du framebuffer spécifique au casque

## Contexte

L'atelier IWSDK doit rester fluide et stéréoscopique lorsque le navigateur Meta Quest entre dans une session immersive. Une image figée suivie de zones noires peut indiquer un rendu XR non alimenté.

## Objectifs

Limiter la charge des deux images XR sans altérer la navigation 2D ni remplacer la boucle IWSDK.

## Description

### Exigence vérifiable

**VR-RENDER-03** : Sur navigateur de casque, un framebuffer WebXR de facteur 0,8 est configuré avant launchXR ; le renderer PC/mobile n'est pas modifié et aucune seconde boucle setAnimationLoop n'est créée.

### Scénario de test

- Fichier de test : [`tests/unit/vrImmersiveRendering.test.ts`](../../tests/unit/vrImmersiveRendering.test.ts)
- Nom / identification : `limite la résolution du framebuffer XR sans modifier le renderer PC/mobile`
- Préconditions : le source de la VR et ses styles sont présents dans le dépôt.
- Résultat attendu : l'invariant concerné est respecté sans modifier les contrôles PC ou mobile.

## Contraintes et limites

Un test du pipeline ne mesure pas les performances natives : elles doivent être vérifiées sur Meta Quest.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et GitHub Actions.

## Références

[Guide VR](../../vr/README.md) · [Tests](../../tests/unit/vrImmersiveRendering.test.ts)
