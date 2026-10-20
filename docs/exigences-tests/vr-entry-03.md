---
id: "VR-ENTRY-03"
titre: "Exigence de test VR — ne masque ni le bouton de la carte ni les actions WebXR non équivalentes"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — ne masque ni le bouton de la carte ni les actions WebXR non équivalentes

## Contexte

ArduinoBlock Studio VR dispose d'un contrôle officiel d'entrée en immersion dans la carte de l'application. Un runtime WebXR ou un émulateur peut afficher un bouton générique supplémentaire.

## Objectifs

Le masquage reste limité aux doublons « Enter VR » hors de la carte. Les actions « Exit VR », « Enter VR settings » et le contrôle de la carte conservent leur comportement.

## Description

### Exigence vérifiable

**VR-ENTRY-03** : Le masquage reste limité aux doublons « Enter VR » hors de la carte. Les actions « Exit VR », « Enter VR settings » et le contrôle de la carte conservent leur comportement.

### Scénario de test

- Fichier de test : [`tests/unit/vrExternalEntry.test.ts`](../../tests/unit/vrExternalEntry.test.ts)
- Nom / identification : `ne masque ni le bouton de la carte ni les actions WebXR non équivalentes`
- Préconditions : `vr/index.html` fournit la carte de commandes et `vr/src/externalVrEntry.ts` contrôle les éventuels doublons.
- Résultat attendu : Le masquage reste limité aux doublons « Enter VR » hors de la carte. Les actions « Exit VR », « Enter VR settings » et le contrôle de la carte conservent leur comportement.

## Contraintes et limites

L'essai DOM automatisé ne remplace pas la vérification sur un navigateur WebXR ou un casque Meta Quest physique.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et GitHub Actions.

## Références

[Code de masquage](../../vr/src/externalVrEntry.ts) · [Entrée VR](../../vr/src/main.ts) · [Test](../../tests/unit/vrExternalEntry.test.ts)
