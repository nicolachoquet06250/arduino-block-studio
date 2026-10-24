---
id: "VR-XR-INTERACTION-01"
titre: "Exigence de test VR — conversion UV des événements de raycast IWSDK"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-24"
---

# Exigence de test VR — conversion UV des événements de raycast IWSDK

## Contexte

La position réelle sur la dalle est fournie par les coordonnées UV des intersections ray/poke. Les coordonnées invalides ne doivent jamais activer un bouton.

## Objectifs

Rétablir les interactions Meta Quest avec l'écran incurvé et celui du Stream Deck sans modifier les interactions PC/mobile.

## Description

### Exigence vérifiable

**VR-XR-INTERACTION-01** : La conversion prend en charge les formats uv, intersection.uv et intersections[0].uv, puis rejette NaN et les événements vides.

### Scénario de test

- Fichier de test : [`tests/unit/vrXRSurfacePointer.test.ts`](../../tests/unit/vrXRSurfacePointer.test.ts)
- Nom / identification : `lit les coordonnées UV des événements IWSDK, y compris une intersection encapsulée`
- Préconditions : le code TypeScript des écrans et le module de pointer XR sont disponibles.
- Résultat attendu : le ciblage enregistré dans IWSDK déclenche les opérations appropriées et respecte le cycle de visibilité.

## Contraintes et limites

Les tests unitaires vérifient le routage et le contrat UV ; la validation physique du rayon, du clic et du poke sur Quest nécessite un casque.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et CI GitHub Actions.

## Références

[Gestion du raycast XR](../../vr/src/xrSurfacePointer.ts) · [Conversions UV](../../vr/src/xrSurfacePointerEvent.ts) · [Tests](../../tests/unit/vrXRSurfacePointer.test.ts)
