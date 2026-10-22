---
id: "VR-DECK-POWER-02"
titre: "Exigence de test VR — éteint le Stream Deck avec la même animation cathodique PC et Quest que le moniteur"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-22"
---

# Exigence de test VR — éteint le Stream Deck avec la même animation cathodique PC et Quest que le moniteur

## Contexte

L’atelier WebXR possède un moniteur incurvé et un Stream Deck modélisé en FBX, dont le panneau tactile ne doit fonctionner que dans le contexte de l’éditeur de blocs.

## Objectifs

Fermer simultanément les deux interfaces en réutilisant la même animation shader CRT que l’écran incurvé, sans interrompre le verrouillage du pointeur sur PC.

## Description

### Exigence vérifiable

**VR-DECK-POWER-02** : Au clic sur « Masquer les blocs », les deux écrans appellent leur méthode shutdown ; le Stream Deck partage la progression et le fragment shader CRT du moniteur, animés en requestAnimationFrame sur PC et en onXRFrame dans le casque. Les interactions sont interrompues dès l’extinction, puis la dalle FBX noire redevient visible. Une réouverture annule proprement la transition.

### Scénario de test

- Fichier de test : [`tests/unit/vrStreamDeckScreen.test.ts`](../../tests/unit/vrStreamDeckScreen.test.ts)
- Nom / identification : `éteint le Stream Deck avec la même animation cathodique PC et Quest que le moniteur`
- Préconditions : Les deux interfaces sont visibles et le canvas WebGL est actif.
- Résultat attendu : La dalle du Stream Deck se contracte en rayon lumineux puis redevient noire, tandis que les actions tactiles et manettes sont bloquées pendant l’extinction ; les contrôles reprennent après réouverture.

## Contraintes et limites

Les assertions couvrent le câblage du cycle de vie et le shader partagé ; un essai visuel sur le FBX réel reste nécessaire pour vérifier le rendu exact et l’alignement géométrique dans le casque.

## Validation

`npm run test:unit`, `npm run test:requirements:check`, `npm run vr:typecheck`, `npm run vr:build` et GitHub Actions.

## Références

[Écran Stream Deck](../../vr/src/workshop/streamDeckScreen.ts) · [Écran incurvé](../../vr/src/monitorEditor.ts) · [Shader CRT commun](../../vr/src/monitorShutdown.ts) · [Intégration atelier](../../vr/src/main.ts)
