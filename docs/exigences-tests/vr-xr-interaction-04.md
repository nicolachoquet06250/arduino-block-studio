---
id: "VR-XR-INTERACTION-04"
titre: "Exigence de test VR — désactivation des raycasts après extinction"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-24"
---

# Exigence de test VR — désactivation des raycasts après extinction

## Contexte

Un écran masqué ou en extinction CRT ne doit plus intercepter les rayons XR ; sa réouverture doit restaurer le ciblage.

## Objectifs

Rétablir les interactions Meta Quest avec l'écran incurvé et celui du Stream Deck sans modifier les interactions PC/mobile.

## Description

### Exigence vérifiable

**VR-XR-INTERACTION-04** : Les proxies de raycast sont désactivés à la fermeture et rendus actifs uniquement lorsque leurs écrans respectifs sont visibles.

### Scénario de test

- Fichier de test : [`tests/unit/vrXRSurfacePointer.test.ts`](../../tests/unit/vrXRSurfacePointer.test.ts)
- Nom / identification : `ne conserve aucune cible XR active lorsque les écrans sont éteints`
- Préconditions : le code TypeScript des écrans et le module de pointer XR sont disponibles.
- Résultat attendu : le ciblage enregistré dans IWSDK déclenche les opérations appropriées et respecte le cycle de visibilité.

## Contraintes et limites

Les tests unitaires vérifient le routage et le contrat UV ; la validation physique du rayon, du clic et du poke sur Quest nécessite un casque.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et CI GitHub Actions.

## Références

[Gestion du raycast XR](../../vr/src/xrSurfacePointer.ts) · [Conversions UV](../../vr/src/xrSurfacePointerEvent.ts) · [Tests](../../tests/unit/vrXRSurfacePointer.test.ts)
