---
id: "VR-ENTRY-05"
titre: "Exigence de test VR — préserver les conteneurs WebXR et les commandes de la scène"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-22"
---

# Exigence de test VR — préserver les conteneurs WebXR et les commandes de la scène

## Contexte

Le runtime IWSDK/WebXR peut injecter des conteneurs DOM lors du passage à une session immersive. Le sélecteur générique `div:last-of-type { display: none; }` peut masquer arbitrairement ces conteneurs, voire empêcher l'affichage VR. Il doit être supprimé au profit du masquage ciblé des boutons Enter VR supplémentaires.

## Objectifs

Conserver intégralement les éléments du moteur de rendu, la scène, les actions et le loader, quel que soit l'ordre d'insertion des `div` externes.

## Description

### Exigence vérifiable

**VR-ENTRY-05** : le CSS critique ne contient aucun sélecteur global masquant les derniers `div` et préserve `#scene-container`, `.vr-actions` et la progression du chargement. Seules les entrées VR externes sont masquées par des sélecteurs de bouton explicites.

### Scénario de test

- Fichier de test : [`tests/unit/vrExternalEntry.test.ts`](../../tests/unit/vrExternalEntry.test.ts)
- Nom / identification : `ne masque jamais les conteneurs DOM internes du runtime WebXR`
- Préconditions : le HTML VR contient le style inline critique et le DOM de test réunit les conteneurs du rendu et des commandes.
- Résultat attendu : un conteneur externe terminal reste visible ; la scène VR, les commandes et la barre de chargement restent visibles.

## Contraintes et limites

La validation DOM automatisée ne remplace pas un contrôle de rendu stéréoscopique réel dans un casque Meta Quest.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:build` et GitHub Actions.

## Références

[Entrée HTML VR](../../vr/index.html) · [Test](../../tests/unit/vrExternalEntry.test.ts)
