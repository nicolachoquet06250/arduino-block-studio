---
id: "VR-BROWSER-04"
titre: "Exigence de test VR — verrouille la souris au clic sur le canvas et pilote la caméra existante uniquement hors XR"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-22"
---

# Exigence de test VR — verrouille la souris au clic sur le canvas et pilote la caméra existante uniquement hors XR

## Contexte

L'atelier Arduino est aussi utilisable sur ordinateur et smartphone sans casque Meta Quest.

## Objectifs

Permettre l'exploration et la navigation à la première personne hors WebXR, sans modifier le suivi de tête et les joysticks natifs du casque.

## Description

### Exigence vérifiable

**VR-BROWSER-04** : Un clic capture le pointeur sur le canvas, les deltas de souris pilotent la caméra sous le rig IWSDK, et **les clics sur les boutons spatiaux (notamment « Voir les blocs ») ne libèrent jamais ce verrouillage**. La touche Échap et l'entrée XR peuvent le libérer intentionnellement.

### Scénario de test

- Fichier de test : [`tests/unit/vrBrowserNavigation.test.ts`](../../tests/unit/vrBrowserNavigation.test.ts)
- Nom / identification : `verrouille la souris au clic sur le canvas et pilote la caméra existante uniquement hors XR`
- Préconditions : entrée immersive chargée avec caméra IWSDK, HTML et contrôles navigateur.
- Résultat attendu : Un clic capture le pointeur sur le canvas ; un clic sur une commande spatiale déclenche son action sans sortie du Pointer Lock ; Échap ou l'entrée XR conservent leur comportement normal.

## Contraintes et limites

La validation DOM n'émule pas un casque physique ni les interactions WebGL sur téléphone réel. Les limites de collision navigateur se basent sur l'emprise de l'atelier et du bureau.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et GitHub Actions.

## Références

[Navigation navigateur](../../vr/src/browserNavigation.ts) · [Entrée VR](../../vr/index.html) · [Tests](../../tests/unit/vrBrowserNavigation.test.ts)
