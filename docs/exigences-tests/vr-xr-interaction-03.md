---
id: "VR-XR-INTERACTION-03"
titre: "Exigence de test VR — interactions contrôleur et main sur les deux écrans"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-24"
---

# Exigence de test VR — interactions contrôleur et main sur les deux écrans

## Contexte

Les événements pointerdown, pointermove et pointerup IWSDK pilotent l'éditeur et les commandes Stream Deck tout en conservant la gestion des événements DOM souris et tactiles.

## Objectifs

Rétablir les interactions Meta Quest avec l'écran incurvé et celui du Stream Deck sans modifier les interactions PC/mobile.

## Description

### Exigence vérifiable

**VR-XR-INTERACTION-03** : Les gestes press/release, le survol et les clics sont reliés aux zones UV d'origine sans conserver le chemin indépendant selectstart du WebXRManager.

### Scénario de test

- Fichier de test : [`tests/unit/vrXRSurfacePointer.test.ts`](../../tests/unit/vrXRSurfacePointer.test.ts)
- Nom / identification : `route les pressions XR vers les UV des écrans, sans dupliquer les clics PC/mobile`
- Préconditions : le code TypeScript des écrans et le module de pointer XR sont disponibles.
- Résultat attendu : le ciblage enregistré dans IWSDK déclenche les opérations appropriées et respecte le cycle de visibilité.

## Contraintes et limites

Les tests unitaires vérifient le routage et le contrat UV ; la validation physique du rayon, du clic et du poke sur Quest nécessite un casque.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et CI GitHub Actions.

## Références

[Gestion du raycast XR](../../vr/src/xrSurfacePointer.ts) · [Conversions UV](../../vr/src/xrSurfacePointerEvent.ts) · [Tests](../../tests/unit/vrXRSurfacePointer.test.ts)
