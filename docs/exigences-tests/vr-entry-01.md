---
id: "VR-ENTRY-01"
titre: "Exigence de test VR — masque le bouton Enter VR central injecté sans masquer celui de la carte"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — masque le bouton Enter VR central injecté sans masquer celui de la carte

## Contexte

ArduinoBlock Studio VR propose déjà un bouton « Entrer en VR » dans la carte des actions. Le navigateur, l'émulateur ou le runtime WebXR peut ajouter séparément un bouton « Enter VR » au centre de la fenêtre. Cela crée deux points d'entrée visuellement concurrents.

## Objectifs

Ne laisser visible que le contrôle officiel de la carte de l'application, sans désactiver la possibilité d'entrer ou de sortir de l'immersion WebXR. Supprimer également les doublons ajoutés tardivement par des scripts tiers.

## Description

### Exigence vérifiable

**VR-ENTRY-01** : masquer les boutons « Enter VR » extérieurs à la carte, y compris le `#VRButton` générique créé par certains runtimes ; préserver les boutons `#enter-vr` et `#open-editor` et leurs gestionnaires d'évènements.

### Scénario de test

- Fichier de test : [`tests/unit/vrExternalEntry.test.ts`](../../tests/unit/vrExternalEntry.test.ts)
- Nom / identification : `masque le bouton Enter VR central injecté sans masquer celui de la carte`
- Préconditions : la carte des actions VR est présente dans `vr/index.html`.
- Résultat attendu : tout bouton doublon est invisible et retiré de la navigation clavier, le bouton officiel de la carte reste cliquable, les boutons WebXR ajoutés tardivement sont traités.

## Contraintes et limites

Les contrôles automatisés vérifient le DOM et les sélecteurs CSS. L'émulateur IWSDK et Meta Quest doivent être essayés manuellement pour confirmer l'emplacement des éléments injectés selon leur version.

## Validation

`npm run test:unit`, `npm run test:requirements:check`, `npm run vr:typecheck`, `npm run vr:build` et GitHub Actions.

## Références

[Masquage des entrées doublons](../../vr/src/externalVrEntry.ts) · [Styles](../../vr/src/style.css) · [Point d'entrée VR](../../vr/src/main.ts) · [Tests](../../tests/unit/vrExternalEntry.test.ts)
