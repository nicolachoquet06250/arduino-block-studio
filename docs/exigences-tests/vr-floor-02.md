---
id: "VR-FLOOR-02"
titre: "Exigence de test VR — garde le point de départ au centre de la surface praticable"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-20"
---

# Exigence de test VR — garde le point de départ au centre de la surface praticable

## Contexte

Dans Meta IWSDK, la locomotion ne détecte pas automatiquement les collisions avec un simple mesh Three.js. Sans environnement statique enregistré, le joueur tombe sans fin.

## Objectifs

Le point de départ est couvert par le sol avec une marge suffisante, à l'inverse de positions situées hors de ses limites.

## Description

### Exigence vérifiable

**VR-FLOOR-02** valide la présence et la géométrie du sol VR à l'entrée et lors des changements de scène.

### Scénario de test

- Fichier de test : [`tests/unit/vrFloor.test.ts`](../../tests/unit/vrFloor.test.ts)
- Nom / identification : `garde le point de départ au centre de la surface praticable`
- Préconditions : les scripts de la version VR et son manifeste sont disponibles.
- Résultat attendu : Le point de départ est couvert par le sol avec une marge suffisante, à l'inverse de positions situées hors de ses limites.

## Contraintes et limites

Le contrôle géométrique ne mesure pas les performances du moteur de locomotion sur Meta Quest.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck` et `npm run vr:build`.

## Références

[Spécification VR](../specifications/72-atelier-vr-iwsdk.md) · [Implémentation du sol](../../vr/src/floor.ts) · [Tests](../../tests/unit/vrFloor.test.ts)
