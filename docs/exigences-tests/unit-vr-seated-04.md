---
id: "UNIT-VR-SEATED-04"
titre: "Exigence de test — relie la locomotion assise du navigateur à la chaise FBX et à la hauteur de vue"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-21"
---

# Exigence de test — relie la locomotion assise du navigateur à la chaise FBX et à la hauteur de vue

## Contexte

Le mode navigateur de l’atelier VR doit permettre de déplacer le fauteuil assis, au lieu de couper les contrôles FPS et tactiles.

## Objectifs

Vérifier : relie la locomotion assise du navigateur à la chaise FBX et à la hauteur de vue.

## Description

### Exigence vérifiable

**UNIT-VR-SEATED-04** : La navigation utilise la bonne empreinte, synchronise la chaise FBX et le rig IWSDK et maintient la hauteur de vue assise.

### Scénario de test

- Fichier de test : [`tests/unit/vrChairMotion.test.ts`](../../tests/unit/vrChairMotion.test.ts)
- Nom / identification : `relie la locomotion assise du navigateur à la chaise FBX et à la hauteur de vue`
- Préconditions : contrôleur de navigation navigateur, modèle de déplacement de la chaise et position initiale de l’atelier.
- Résultat attendu : La navigation utilise la bonne empreinte, synchronise la chaise FBX et le rig IWSDK et maintient la hauteur de vue assise.

## Contraintes et limites

Le test unitaire utilise des frames et événements déterministes ; la validation des objets 3D réels en navigateur nécessite les E2E ainsi qu’un essai sur appareil physique.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, GitHub Actions.

## Références

[Navigation](../../vr/src/browserNavigation.ts) · [Assise](../../vr/src/workshop/chairSession.ts) · [Mouvement](../../vr/src/workshop/chairMotion.ts) · [Tests](../../tests/unit/vrChairMotion.test.ts)
