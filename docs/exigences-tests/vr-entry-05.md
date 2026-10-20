---
id: "VR-ENTRY-05"
titre: "Exigence de test VR — applique le CSS global aux derniers div sans masquer la scène, les actions et le loader"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — applique le CSS global aux derniers div sans masquer la scène, les actions et le loader

## Contexte

Le runtime IWSDK/WebXR peut injecter un conteneur d'interface à masquer dans le DOM du mode immersif. L'application conserve le rendu 3D et la navigation sur la carte de contrôles.

## Objectifs

Ajouter la règle CSS globale `div:last-of-type { display: none; }` uniquement dans le HTML critique de l'entrée VR, en préservant explicitement les éléments fonctionnels également ciblés.

## Description

### Exigence vérifiable

**VR-ENTRY-05** : Le CSS du HTML VR masque un dernier `div` injecté sans masquer `#scene-container`, la barre de progression ni `.vr-actions`.

### Scénario de test

- Fichier de test : [`tests/unit/vrExternalEntry.test.ts`](../../tests/unit/vrExternalEntry.test.ts)
- Nom / identification : `applique le CSS global aux derniers div sans masquer la scène, les actions et le loader`
- Préconditions : le HTML VR contient le style inline critique et le DOM de test réunit les conteneurs du rendu et des commandes.
- Résultat attendu : un conteneur externe terminal est masqué ; le rendu VR, les commandes et la barre de chargement conservent leur affichage.

## Contraintes et limites

Le sélecteur CSS demeure volontairement large, conformément à la demande, et peut affecter d'autres derniers `div` injectés dans des hiérarchies non couvertes. Une vérification sur émulateur et casque Meta Quest reste nécessaire.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:build` et GitHub Actions.

## Références

[Entrée HTML VR](../../vr/index.html) · [Test](../../tests/unit/vrExternalEntry.test.ts)
