---
id: "VR-LOADING-06"
titre: "Exigence de test VR — masque seulement après chargement du niveau, FBX, textures et rendu"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — masque seulement après chargement du niveau, FBX, textures et rendu

## Contexte

Le FBX de l'atelier ArduinoBlock Studio est volumineux ; sans overlay, l'utilisateur voit une pièce partiellement construite ou un écran vide pendant la création IWSDK, le téléchargement et le rendu du modèle.

## Objectifs

Le runtime n'efface le splash qu'après le chargement du niveau IWSDK, de la hiérarchie FBX, des textures et l'affichage de la scène.

## Description

### Exigence vérifiable

**VR-LOADING-06** contrôle le splash VR sur le modèle de celui de l'application 2D, sans disparition prématurée ni attente infinie en cas d'échec.

### Scénario de test

- Fichier de test : [`tests/unit/vrLoading.test.ts`](../../tests/unit/vrLoading.test.ts)
- Nom / identification : `masque seulement après chargement du niveau, FBX, textures et rendu`
- Préconditions : HTML, module de chargement VR, FBX et scripts Meta IWSDK accessibles.
- Résultat attendu : Le runtime n'efface le splash qu'après le chargement du niveau IWSDK, de la hiérarchie FBX, des textures et l'affichage de la scène.

## Contraintes et limites

Les tests vérifient la logique DOM et l'ordre du cycle de chargement ; l'affichage WebXR dans un casque Meta Quest doit aussi être contrôlé manuellement. Aucune progression chiffrée artificielle n'est affichée.

## Validation

`npm run test:unit`, `npm run test:requirements:check`, `npm run vr:typecheck`, `npm run vr:build` et pipeline GitHub Actions.

## Références

[Module du loader](../../vr/src/loading.ts) · [Entrée VR](../../vr/index.html) · [Tests](../../tests/unit/vrLoading.test.ts) · [Chargement de l'atelier](../../vr/src/workshop/loadWorkshop.ts)
