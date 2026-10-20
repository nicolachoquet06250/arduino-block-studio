---
id: "VR-ENTRY-04"
titre: "Exigence de test VR — conserve le contrôle XR officiel et cache visuellement les boutons résiduels"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — conserve le contrôle XR officiel et cache visuellement les boutons résiduels

## Contexte

ArduinoBlock Studio VR dispose d'un contrôle officiel d'entrée en immersion dans la carte de l'application. Un runtime WebXR ou un émulateur peut afficher un bouton générique supplémentaire.

## Objectifs

L'application conserve le lien entre le bouton officiel et World.launchXR()/exitXR(), tandis que le sélecteur CSS masque les doublons, même si des styles tiers sont appliqués.

## Description

### Exigence vérifiable

**VR-ENTRY-04** : L'application conserve le lien entre le bouton officiel et World.launchXR()/exitXR(), tandis que le sélecteur CSS masque les doublons, même si des styles tiers sont appliqués.

### Scénario de test

- Fichier de test : [`tests/unit/vrExternalEntry.test.ts`](../../tests/unit/vrExternalEntry.test.ts)
- Nom / identification : `conserve le contrôle XR officiel et cache visuellement les boutons résiduels`
- Préconditions : `vr/index.html` fournit la carte de commandes et `vr/src/externalVrEntry.ts` contrôle les éventuels doublons.
- Résultat attendu : L'application conserve le lien entre le bouton officiel et World.launchXR()/exitXR(), tandis que le sélecteur CSS masque les doublons, même si des styles tiers sont appliqués.

## Contraintes et limites

L'essai DOM automatisé ne remplace pas la vérification sur un navigateur WebXR ou un casque Meta Quest physique.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et GitHub Actions.

## Références

[Code de masquage](../../vr/src/externalVrEntry.ts) · [Entrée VR](../../vr/src/main.ts) · [Test](../../tests/unit/vrExternalEntry.test.ts)
