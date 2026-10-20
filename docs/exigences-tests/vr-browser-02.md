---
id: "VR-BROWSER-02"
titre: "Exigence de test VR — avance dans la direction horizontale de la caméra avec ZQWS, ZQSD, WASD et les flèches"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — avance dans la direction horizontale de la caméra avec ZQWS, ZQSD, WASD et les flèches

## Contexte

L'atelier Arduino est aussi utilisable sur ordinateur et smartphone sans casque Meta Quest.

## Objectifs

Permettre l'exploration et la navigation à la première personne hors WebXR, sans modifier le suivi de tête et les joysticks natifs du casque.

## Description

### Exigence vérifiable

**VR-BROWSER-02** : Les axes reconnaissent les claviers français/anglais et les flèches, et la direction d'avance dépend du lacet de la caméra, sans composante verticale.

### Scénario de test

- Fichier de test : [`tests/unit/vrBrowserNavigation.test.ts`](../../tests/unit/vrBrowserNavigation.test.ts)
- Nom / identification : `avance dans la direction horizontale de la caméra avec ZQWS, ZQSD, WASD et les flèches`
- Préconditions : entrée immersive chargée avec caméra IWSDK, HTML et contrôles navigateur.
- Résultat attendu : Les axes reconnaissent les claviers français/anglais et les flèches, et la direction d'avance dépend du lacet de la caméra, sans composante verticale.

## Contraintes et limites

La validation DOM n'émule pas un casque physique ni les interactions WebGL sur téléphone réel. Les limites de collision navigateur se basent sur l'emprise de l'atelier et du bureau.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et GitHub Actions.

## Références

[Navigation navigateur](../../vr/src/browserNavigation.ts) · [Entrée VR](../../vr/index.html) · [Tests](../../tests/unit/vrBrowserNavigation.test.ts)
