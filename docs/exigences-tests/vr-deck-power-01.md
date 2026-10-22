---
id: "VR-DECK-POWER-01"
titre: "Exigence de test VR — n’allume le Stream Deck que lorsque les blocs du moniteur sont affichés"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-22"
---

# Exigence de test VR — n’allume le Stream Deck que lorsque les blocs du moniteur sont affichés

## Contexte

L’atelier WebXR possède un moniteur incurvé et un Stream Deck modélisé en FBX, dont le panneau tactile ne doit fonctionner que dans le contexte de l’éditeur de blocs.

## Objectifs

N’afficher aucune interface sur le Stream Deck tant que les blocs ne sont pas visibles sur l’écran de l’ordinateur, et remettre la surface en veille lors des changements de scène.

## Description

### Exigence vérifiable

**VR-DECK-POWER-01** : La surface tactile démarre cachée. Elle est activée avec « Voir les blocs », reste inactive après le chargement de l’atelier et est désactivée immédiatement lorsque la scène est quittée.

### Scénario de test

- Fichier de test : [`tests/unit/vrStreamDeckScreen.test.ts`](../../tests/unit/vrStreamDeckScreen.test.ts)
- Nom / identification : `n’allume le Stream Deck que lorsque les blocs du moniteur sont affichés`
- Préconditions : Le modèle Stream Deck et le moniteur de l’atelier ont été initialisés.
- Résultat attendu : Le Stream Deck reste noir au démarrage et quand les blocs ne sont pas affichés ; l’ouverture des blocs affiche les deux écrans ensemble.

## Contraintes et limites

Les assertions couvrent le câblage du cycle de vie et le shader partagé ; un essai visuel sur le FBX réel reste nécessaire pour vérifier le rendu exact et l’alignement géométrique dans le casque.

## Validation

`npm run test:unit`, `npm run test:requirements:check`, `npm run vr:typecheck`, `npm run vr:build` et GitHub Actions.

## Références

[Écran Stream Deck](../../vr/src/workshop/streamDeckScreen.ts) · [Écran incurvé](../../vr/src/monitorEditor.ts) · [Shader CRT commun](../../vr/src/monitorShutdown.ts) · [Intégration atelier](../../vr/src/main.ts)
