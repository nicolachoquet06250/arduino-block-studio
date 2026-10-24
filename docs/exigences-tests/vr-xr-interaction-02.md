---
id: "VR-XR-INTERACTION-02"
titre: "Exigence de test VR — déclaration ECS des cibles de rayon XR"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-24"
---

# Exigence de test VR — déclaration ECS des cibles de rayon XR

## Contexte

La scène doit enregistrer un mesh de ciblage invisible en RayInteractable et PokeInteractable pour chaque dalle, sans détacher les FBX de leur hiérarchie.

## Objectifs

Rétablir les interactions Meta Quest avec l'écran incurvé et celui du Stream Deck sans modifier les interactions PC/mobile.

## Description

### Exigence vérifiable

**VR-XR-INTERACTION-02** : Les cibles gardent la même géométrie UV, persistent entre rechargements de niveau, et sont supprimées proprement à la destruction.

### Scénario de test

- Fichier de test : [`tests/unit/vrXRSurfacePointer.test.ts`](../../tests/unit/vrXRSurfacePointer.test.ts)
- Nom / identification : `expose les deux surfaces au système de rayons et de contact des mains IWSDK`
- Préconditions : le code TypeScript des écrans et le module de pointer XR sont disponibles.
- Résultat attendu : le ciblage enregistré dans IWSDK déclenche les opérations appropriées et respecte le cycle de visibilité.

## Contraintes et limites

Les tests unitaires vérifient le routage et le contrat UV ; la validation physique du rayon, du clic et du poke sur Quest nécessite un casque.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et CI GitHub Actions.

## Références

[Gestion du raycast XR](../../vr/src/xrSurfacePointer.ts) · [Conversions UV](../../vr/src/xrSurfacePointerEvent.ts) · [Tests](../../tests/unit/vrXRSurfacePointer.test.ts)
