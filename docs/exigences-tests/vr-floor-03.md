---
id: "VR-FLOOR-03"
titre: "Exigence de test VR — enregistre un collider locomotion persistant entre les scènes"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — enregistre un collider locomotion persistant entre les scènes

## Contexte

Dans Meta IWSDK, la locomotion ne détecte pas automatiquement les collisions avec un simple mesh Three.js. Sans environnement statique enregistré, le joueur tombe sans fin.

## Objectifs

La scène contient un sol 3D déclaré LocomotionEnvironment statique, créé comme entité persistante avant la transition vers l'accueil.

## Description

### Exigence vérifiable

**VR-FLOOR-03** valide la présence et la géométrie du sol VR à l'entrée et lors des changements de scène.

### Scénario de test

- Fichier de test : [`tests/unit/vrFloor.test.ts`](../../tests/unit/vrFloor.test.ts)
- Nom / identification : `enregistre un collider locomotion persistant entre les scènes`
- Préconditions : les scripts de la version VR et son manifeste sont disponibles.
- Résultat attendu : La scène contient un sol 3D déclaré LocomotionEnvironment statique, créé comme entité persistante avant la transition vers l'accueil.

## Contraintes et limites

Le test structurel vérifie le branchement du moteur; un essai casque ou émulateur reste nécessaire pour confirmer le contact physique.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck` et `npm run vr:build`.

## Références

[Spécification VR](../specifications/72-atelier-vr-iwsdk.md) · [Implémentation du sol](../../vr/src/floor.ts) · [Tests](../../tests/unit/vrFloor.test.ts)
