---
id: "UNIT-VR-SEATED-03"
titre: "Exigence de test — valide la destination du navigateur seulement si la chaise entière reste dans la zone libre"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-21"
---

# Exigence de test — valide la destination du navigateur seulement si la chaise entière reste dans la zone libre

## Contexte

Le mode navigateur de l’atelier VR doit permettre de déplacer le fauteuil assis, au lieu de couper les contrôles FPS et tactiles.

## Objectifs

Vérifier : valide la destination du navigateur seulement si la chaise entière reste dans la zone libre.

## Description

### Exigence vérifiable

**UNIT-VR-SEATED-03** : Les destinations valides déplacent la chaise ; les collisions contre bureau et murs ainsi que les coordonnées invalides sont refusées.

### Scénario de test

- Fichier de test : [`tests/unit/vrChairMotion.test.ts`](../../tests/unit/vrChairMotion.test.ts)
- Nom / identification : `valide la destination du navigateur seulement si la chaise entière reste dans la zone libre`
- Préconditions : contrôleur de navigation navigateur, modèle de déplacement de la chaise et position initiale de l’atelier.
- Résultat attendu : Les destinations valides déplacent la chaise ; les collisions contre bureau et murs ainsi que les coordonnées invalides sont refusées.

## Contraintes et limites

Le test unitaire utilise des frames et événements déterministes ; la validation des objets 3D réels en navigateur nécessite les E2E ainsi qu’un essai sur appareil physique.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, GitHub Actions.

## Références

[Navigation](../../vr/src/browserNavigation.ts) · [Assise](../../vr/src/workshop/chairSession.ts) · [Mouvement](../../vr/src/workshop/chairMotion.ts) · [Tests](../../tests/unit/vrChairMotion.test.ts)
