---
id: "UNIT-VR-SEATED-01"
titre: "Exigence de test — conserve ZQSD et les mêmes déplacements PC quand le joueur s’assoit ou se relève"
type: "specification"
statut: "implémenté"
mise_a_jour: "2026-10-21"
---

# Exigence de test — conserve ZQSD et les mêmes déplacements PC quand le joueur s’assoit ou se relève

## Contexte

Le mode navigateur de l’atelier VR doit permettre de déplacer le fauteuil assis, au lieu de couper les contrôles FPS et tactiles.

## Objectifs

Vérifier : conserve ZQSD et les mêmes déplacements PC quand le joueur s’assoit ou se relève.

## Description

### Exigence vérifiable

**UNIT-VR-SEATED-01** : Le clavier ZQSD/WASD/flèches pilote les axes habituels pendant l’assise et debout, en déplaçant le rig et, assis, la chaise.

### Scénario de test

- Fichier de test : [`tests/unit/vrBrowserNavigation.test.ts`](../../tests/unit/vrBrowserNavigation.test.ts)
- Nom / identification : `conserve ZQSD et les mêmes déplacements PC quand le joueur s’assoit ou se relève`
- Préconditions : contrôleur de navigation navigateur, modèle de déplacement de la chaise et position initiale de l’atelier.
- Résultat attendu : Le clavier ZQSD/WASD/flèches pilote les axes habituels pendant l’assise et debout, en déplaçant le rig et, assis, la chaise.

## Contraintes et limites

Le test unitaire utilise des frames et événements déterministes ; la validation des objets 3D réels en navigateur nécessite les E2E ainsi qu’un essai sur appareil physique.

## Validation

`npm run test:requirements:check`, `npm run test:unit`, `npm run vr:typecheck`, GitHub Actions.

## Références

[Navigation](../../vr/src/browserNavigation.ts) · [Assise](../../vr/src/workshop/chairSession.ts) · [Mouvement](../../vr/src/workshop/chairMotion.ts) · [Tests](../../tests/unit/vrBrowserNavigation.test.ts)
