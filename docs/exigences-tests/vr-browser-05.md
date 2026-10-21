---
id: "VR-BROWSER-05"
titre: "Exigence de test VR — autorise le regard tactile et un joystick analogique diagonal sur téléphone"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-21"
---

# Exigence de test VR — autorise le regard tactile et un joystick analogique diagonal sur téléphone

## Contexte

L'atelier Arduino est aussi utilisable sur ordinateur et smartphone sans casque Meta Quest.

## Objectifs

Permettre l'exploration et la navigation à la première personne hors WebXR, sans modifier le suivi de tête et les joysticks natifs du casque.

## Description

### Exigence vérifiable

**VR-BROWSER-05** : Un glissement tactile oriente la caméra et le joystick analogique libre permet une marche multidirectionnelle, diagonale et proportionnelle à l'inclinaison, puis se recentre sans inertie, sans afficher ces commandes en immersion.

### Scénario de test

- Fichier de test : [`tests/unit/vrBrowserNavigation.test.ts`](../../tests/unit/vrBrowserNavigation.test.ts)
- Nom / identification : `autorise le regard tactile et un joystick analogique diagonal sur téléphone`
- Préconditions : entrée immersive chargée avec caméra IWSDK, HTML et contrôles navigateur.
- Résultat attendu : Un glissement tactile oriente la caméra et le joystick analogique déplace le joueur sur téléphone, sans afficher ces commandes en immersion.

## Contraintes et limites

La validation DOM n'émule pas un casque physique ni les interactions WebGL sur téléphone réel. Les limites de collision navigateur se basent sur l'emprise de l'atelier et du bureau.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et GitHub Actions.

## Références

[Navigation navigateur](../../vr/src/browserNavigation.ts) · [Entrée VR](../../vr/index.html) · [Tests](../../tests/unit/vrBrowserNavigation.test.ts)
