---
id: "UNIT-VR-RETICLE-03"
titre: "Exigence de test — s’appuie sur les hitboxes IWSDK réelles et respecte le mode XR et la navigation FPS"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-21"
---

# Exigence de test — s’appuie sur les hitboxes IWSDK réelles et respecte le mode XR et la navigation FPS

## Contexte

Le réticule du navigateur 3D doit signaler une sélection possible sans perturber le regard libre ou la VR native.

## Objectifs

Vérifier : s’appuie sur les hitboxes IWSDK réelles et respecte le mode XR et la navigation FPS.

## Description

### Exigence vérifiable

**UNIT-VR-RETICLE-03** : Le contrôleur vise les meshes interactifs et la chaise, conserve le Pointer Lock et masque le HUD en VR native.

### Scénario de test

- Fichier de test : [`tests/unit/vrReticle.test.ts`](../../tests/unit/vrReticle.test.ts)
- Nom / identification : `s’appuie sur les hitboxes IWSDK réelles et respecte le mode XR et la navigation FPS`
- Préconditions : code du réticule et règles d'interaction chargés.
- Résultat attendu : Le contrôleur vise les meshes interactifs et la chaise, conserve le Pointer Lock et masque le HUD en VR native.

## Contraintes et limites

La suite unitaire vérifie la logique et les points d'intégration statiques ; le rendu complet dépend des tests Playwright et du moteur IWSDK.

## Validation

`npm run test:requirements:check`, `npm run test:unit` et pipeline GitHub Actions.

## Références

[Spécification](../specifications/vr-browser-reticle.md) · [Test](../../tests/unit/vrReticle.test.ts)
