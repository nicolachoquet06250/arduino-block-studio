---
id: "VR-BROWSER-01"
titre: "Exigence de test VR — limite le regard vertical à 60 degrés et conserve la rotation horizontale illimitée"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — limite le regard vertical à 60 degrés et conserve la rotation horizontale illimitée

## Contexte

L'atelier Arduino est aussi utilisable sur ordinateur et smartphone sans casque Meta Quest.

## Objectifs

Permettre l'exploration et la navigation à la première personne hors WebXR, sans modifier le suivi de tête et les joysticks natifs du casque.

## Description

### Exigence vérifiable

**VR-BROWSER-01** : Les angles calculés bornent le regard vertical à ±60° et laissent le lacet sans limite.

### Scénario de test

- Fichier de test : [`tests/unit/vrBrowserNavigation.test.ts`](../../tests/unit/vrBrowserNavigation.test.ts)
- Nom / identification : `limite le regard vertical à 60 degrés et conserve la rotation horizontale illimitée`
- Préconditions : entrée immersive chargée avec caméra IWSDK, HTML et contrôles navigateur.
- Résultat attendu : Les angles calculés bornent le regard vertical à ±60° et laissent le lacet sans limite.

## Contraintes et limites

La validation DOM n'émule pas un casque physique ni les interactions WebGL sur téléphone réel. Les limites de collision navigateur se basent sur l'emprise de l'atelier et du bureau.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et GitHub Actions.

## Références

[Navigation navigateur](../../vr/src/browserNavigation.ts) · [Entrée VR](../../vr/index.html) · [Tests](../../tests/unit/vrBrowserNavigation.test.ts)
