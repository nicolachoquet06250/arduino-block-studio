---
id: "VR-FLOOR-01"
titre: "Exigence de test VR — place le dessus du sol à la hauteur des pieds du joueur"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — place le dessus du sol à la hauteur des pieds du joueur

## Contexte

Dans Meta IWSDK, la locomotion ne détecte pas automatiquement les collisions avec un simple mesh Three.js. Sans environnement statique enregistré, le joueur tombe sans fin.

## Objectifs

La face supérieure du plancher est exactement à y = 0 m et la caméra initiale est au-dessus du sol.

## Description

### Exigence vérifiable

**VR-FLOOR-01** valide la présence et la géométrie du sol VR à l'entrée et lors des changements de scène.

### Scénario de test

- Fichier de test : [`tests/unit/vrFloor.test.ts`](../../tests/unit/vrFloor.test.ts)
- Nom / identification : `place le dessus du sol à la hauteur des pieds du joueur`
- Préconditions : les scripts de la version VR et son manifeste sont disponibles.
- Résultat attendu : La face supérieure du plancher est exactement à y = 0 m et la caméra initiale est au-dessus du sol.

## Contraintes et limites

Ce test vérifie les coordonnées, pas le confort de calibration réelle du casque.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck` et `npm run vr:build`.

## Références

[Spécification VR](../specifications/72-atelier-vr-iwsdk.md) · [Implémentation du sol](../../vr/src/floor.ts) · [Tests](../../tests/unit/vrFloor.test.ts)
