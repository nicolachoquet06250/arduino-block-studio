---
id: "VR-ENTRY-02"
titre: "Exigence de test VR — masque un second bouton Enter VR ajouté après le chargement de la scène"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — masque un second bouton Enter VR ajouté après le chargement de la scène

## Contexte

ArduinoBlock Studio VR dispose d'un contrôle officiel d'entrée en immersion dans la carte de l'application. Un runtime WebXR ou un émulateur peut afficher un bouton générique supplémentaire.

## Objectifs

Les boutons WebXR « Enter VR » ajoutés dynamiquement à la scène après le démarrage sont masqués et retirés de l'accessibilité afin que seul le contrôle situé dans la carte demeure visible.

## Description

### Exigence vérifiable

**VR-ENTRY-02** : Les boutons WebXR « Enter VR » ajoutés dynamiquement à la scène après le démarrage sont masqués et retirés de l'accessibilité afin que seul le contrôle situé dans la carte demeure visible.

### Scénario de test

- Fichier de test : [`tests/unit/vrExternalEntry.test.ts`](../../tests/unit/vrExternalEntry.test.ts)
- Nom / identification : `masque un second bouton Enter VR ajouté après le chargement de la scène`
- Préconditions : `vr/index.html` fournit la carte de commandes et `vr/src/externalVrEntry.ts` contrôle les éventuels doublons.
- Résultat attendu : Les boutons WebXR « Enter VR » ajoutés dynamiquement à la scène après le démarrage sont masqués et retirés de l'accessibilité afin que seul le contrôle situé dans la carte demeure visible.

## Contraintes et limites

L'essai DOM automatisé ne remplace pas la vérification sur un navigateur WebXR ou un casque Meta Quest physique.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, `npm run vr:build` et GitHub Actions.

## Références

[Code de masquage](../../vr/src/externalVrEntry.ts) · [Entrée VR](../../vr/src/main.ts) · [Test](../../tests/unit/vrExternalEntry.test.ts)
