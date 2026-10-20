---
id: "VR-LOADING-02"
titre: "Exigence de test VR — reste visible tant que la scène/FBX se charge et pendant le premier rendu"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — reste visible tant que la scène/FBX se charge et pendant le premier rendu

## Contexte

Le FBX de l'atelier ArduinoBlock Studio est volumineux ; sans overlay, l'utilisateur voit une pièce partiellement construite ou un écran vide pendant la création IWSDK, le téléchargement et le rendu du modèle.

## Objectifs

Le splash attend la scène, le modèle FBX et au moins un premier rendu, en respectant la durée minimale de l'application.

## Description

### Exigence vérifiable

**VR-LOADING-02** contrôle le splash VR sur le modèle de celui de l'application 2D, sans disparition prématurée ni attente infinie en cas d'échec.

### Scénario de test

- Fichier de test : [`tests/unit/vrLoading.test.ts`](../../tests/unit/vrLoading.test.ts)
- Nom / identification : `reste visible tant que la scène/FBX se charge et pendant le premier rendu`
- Préconditions : HTML, module de chargement VR, FBX et scripts Meta IWSDK accessibles.
- Résultat attendu : Le splash attend la scène, le modèle FBX et au moins un premier rendu, en respectant la durée minimale de l'application.

## Contraintes et limites

Les tests vérifient la logique DOM et l'ordre du cycle de chargement ; l'affichage WebXR dans un casque Meta Quest doit aussi être contrôlé manuellement. Aucune progression chiffrée artificielle n'est affichée.

## Validation

`npm run test:unit`, `npm run test:requirements:check`, `npm run vr:typecheck`, `npm run vr:build` et pipeline GitHub Actions.

## Références

[Module du loader](../../vr/src/loading.ts) · [Entrée VR](../../vr/index.html) · [Tests](../../tests/unit/vrLoading.test.ts) · [Chargement de l'atelier](../../vr/src/workshop/loadWorkshop.ts)
