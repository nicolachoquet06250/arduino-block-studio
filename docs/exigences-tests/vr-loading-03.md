---
id: "VR-LOADING-03"
titre: "Exigence de test VR — réaffiche le loader lors de la réouverture du workshop, même depuis le cache"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — réaffiche le loader lors de la réouverture du workshop, même depuis le cache

## Contexte

Le FBX de l'atelier ArduinoBlock Studio est volumineux ; sans overlay, l'utilisateur voit une pièce partiellement construite ou un écran vide pendant la création IWSDK, le téléchargement et le rendu du modèle.

## Objectifs

Le loader reste disponible pour les transitions entre la bibliothèque et l'atelier même quand le modèle 3D est déjà en cache.

## Description

### Exigence vérifiable

**VR-LOADING-03** contrôle le splash VR sur le modèle de celui de l'application 2D, sans disparition prématurée ni attente infinie en cas d'échec.

### Scénario de test

- Fichier de test : [`tests/unit/vrLoading.test.ts`](../../tests/unit/vrLoading.test.ts)
- Nom / identification : `réaffiche le loader lors de la réouverture du workshop, même depuis le cache`
- Préconditions : HTML, module de chargement VR, FBX et scripts Meta IWSDK accessibles.
- Résultat attendu : Le loader reste disponible pour les transitions entre la bibliothèque et l'atelier même quand le modèle 3D est déjà en cache.

## Contraintes et limites

Les tests vérifient la logique DOM et l'ordre du cycle de chargement ; l'affichage WebXR dans un casque Meta Quest doit aussi être contrôlé manuellement. Aucune progression chiffrée artificielle n'est affichée.

## Validation

`npm run test:unit`, `npm run test:requirements:check`, `npm run vr:typecheck`, `npm run vr:build` et pipeline GitHub Actions.

## Références

[Module du loader](../../vr/src/loading.ts) · [Entrée VR](../../vr/index.html) · [Tests](../../tests/unit/vrLoading.test.ts) · [Chargement de l'atelier](../../vr/src/workshop/loadWorkshop.ts)
